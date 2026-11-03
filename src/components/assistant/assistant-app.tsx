"use client";

import { Footer } from "@/components/shell/footer";
import { Header } from "@/components/shell/header";
import { AssistantProvider } from "./assistant-context";
import { Hero } from "./hero";
import { HowItWorks } from "./how-it-works";
import { Workspace } from "./workspace";

export function AssistantApp() {
  return (
    <AssistantProvider>
      <Header />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <Hero />
        <HowItWorks />
        <Workspace />
      </main>
      <Footer />
    </AssistantProvider>
  );
}
