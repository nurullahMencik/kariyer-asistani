import type { Evidence } from "./cv";
import { contentTokens } from "./text";

/**
 * Sentence embeddings for the semantic mode. The browser implementation runs a multilingual
 * model with Transformers.js in a Web Worker; tests use fakes. Vectors must be L2-normalised.
 */
export interface Embedder {
  readonly model: string;
  embed(texts: readonly string[], kind: "query" | "passage"): Promise<Float32Array[]>;
}

export interface Ranked {
  evidence: Evidence;
  score: number;
}

/** Ranks CV sentences for a query; implemented lexically or semantically. */
export interface Ranker {
  readonly mode: "lexical" | "semantic";
  readonly model?: string;
  rank(queries: readonly string[], skillHints?: ReadonlyArray<readonly string[]>): Promise<Ranked[][]>;
}

// A bullet about real work is better evidence than a line in the skills list.
const SECTION_WEIGHT: Record<string, number> = {
  experience: 1,
  projects: 1,
  summary: 0.9,
  certifications: 0.85,
  education: 0.8,
  other: 0.8,
  languages: 0.8,
  skills: 0.6,
  header: 0.3,
};

export function sectionWeight(item: Evidence): number {
  return SECTION_WEIGHT[item.section] ?? 0.8;
}

// ----------------------------------------------------------------------------- lexical (TF-IDF)

type Vector = Map<string, number>;

function termFrequencies(tokens: string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1);
  return counts;
}

function cosine(a: Vector, b: Vector): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const [term, weight] of a) {
    normA += weight * weight;
    const other = b.get(term);
    if (other) dot += weight * other;
  }
  for (const weight of b.values()) normB += weight * weight;
  return normA && normB ? dot / Math.sqrt(normA * normB) : 0;
}

/**
 * TF-IDF over the CV sentences. Skill ids found in a sentence are added as extra terms, so
 * "Docker'la paketledim" and "containerized with Docker" meet on the same `skill:docker` term.
 */
export function createLexicalRanker(evidence: readonly Evidence[]): Ranker {
  const documents = evidence.map((item) => [...contentTokens(item.text), ...item.skills.map((id) => `skill:${id}`)]);
  const documentFrequency = new Map<string, number>();
  for (const tokens of documents) for (const token of new Set(tokens)) documentFrequency.set(token, (documentFrequency.get(token) ?? 0) + 1);
  const idf = (term: string) => Math.log((documents.length + 1) / ((documentFrequency.get(term) ?? 0) + 1)) + 1;
  const toVector = (tokens: string[]): Vector => {
    const vector: Vector = new Map();
    for (const [term, count] of termFrequencies(tokens)) vector.set(term, (1 + Math.log(count)) * idf(term));
    return vector;
  };
  const vectors = documents.map(toVector);

  return {
    mode: "lexical",
    async rank(queries, skillHints = []) {
      return queries.map((query, index) => {
        const tokens = [...contentTokens(query), ...(skillHints[index] ?? []).map((id) => `skill:${id}`)];
        const vector = toVector(tokens);
        return evidence
          .map((item, position) => ({ evidence: item, score: Math.min(1, cosine(vector, vectors[position]!) / 0.5) * sectionWeight(item) }))
          .filter((item) => item.score > 0)
          .sort((a, b) => b.score - a.score || a.evidence.id - b.evidence.id);
      });
    },
  };
}

// ----------------------------------------------------------------------------- semantic

// multilingual-e5 cosine similarities sit in a narrow band; map it to 0..1 for display and scoring.
const SEMANTIC_FLOOR = 0.78;
const SEMANTIC_CEILING = 0.9;

export function semanticScore(cosineSimilarity: number): number {
  return Math.max(0, Math.min(1, (cosineSimilarity - SEMANTIC_FLOOR) / (SEMANTIC_CEILING - SEMANTIC_FLOOR)));
}

function dot(a: Float32Array, b: Float32Array): number {
  let sum = 0;
  for (let index = 0; index < a.length; index += 1) sum += a[index]! * b[index]!;
  return sum;
}

export async function createSemanticRanker(evidence: readonly Evidence[], embedder: Embedder): Promise<Ranker> {
  const passages = await embedder.embed(
    evidence.map((item) => item.text),
    "passage",
  );
  return {
    mode: "semantic",
    model: embedder.model,
    async rank(queries) {
      const vectors = await embedder.embed(queries, "query");
      return vectors.map((vector) =>
        evidence
          .map((item, position) => ({ evidence: item, score: semanticScore(dot(vector, passages[position]!)) * sectionWeight(item) }))
          .filter((item) => item.score > 0)
          .sort((a, b) => b.score - a.score || a.evidence.id - b.evidence.id),
      );
    },
  };
}
