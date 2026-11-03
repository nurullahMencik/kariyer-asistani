"use client";

import { useCallback, useSyncExternalStore } from "react";
import { defaultModel, isModelId, type ModelId } from "@/lib/ai/models";
import { readStorage, writeStorage } from "@/lib/preferences";

// The visitor's own Anthropic key lives ONLY in this tab's sessionStorage (cleared when the
// tab closes) and in memory. It is never sent anywhere except api.anthropic.com.
const KEY_STORAGE = "ka-api-key";
const MODEL_STORAGE = "ka-model";

interface KeyState {
  apiKey: string | null;
  model: ModelId;
}

const listeners = new Set<() => void>();
let cache: KeyState | null = null;

function load(): KeyState {
  if (!cache) {
    const storedModel = readStorage("session", MODEL_STORAGE);
    cache = {
      apiKey: readStorage("session", KEY_STORAGE),
      model: isModelId(storedModel) ? storedModel : defaultModel(),
    };
  }
  return cache;
}

const SERVER_STATE: KeyState = { apiKey: null, model: defaultModel() };

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function update(next: Partial<KeyState>) {
  cache = { ...load(), ...next };
  writeStorage("session", KEY_STORAGE, cache.apiKey);
  writeStorage("session", MODEL_STORAGE, cache.model);
  listeners.forEach((listener) => listener());
}

export function useApiKey() {
  const state = useSyncExternalStore(subscribe, load, () => SERVER_STATE);
  const setApiKey = useCallback((apiKey: string | null) => update({ apiKey }), []);
  const setModel = useCallback((model: ModelId) => update({ model }), []);
  return { apiKey: state.apiKey, model: state.model, setApiKey, setModel };
}
