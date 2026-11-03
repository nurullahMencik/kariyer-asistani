"use client";

import dynamic from "next/dynamic";
import { Footer } from "@/components/shell/footer";
import { Header } from "@/components/shell/header";
import { AssistantProvider, useAssistant } from "./assistant-context";
import { Hero } from "./hero";
import { HowItWorks } from "./how-it-works";
import { Workspace } from "./workspace";

// The key dialog is only needed after a click, so it is a separate chunk.
const KeyDialog = dynamic(() => import("./key-dialog").then((module) => module.KeyDialog), { ssr: false });

function DialogHost() {
  const { state } = useAssistant();
  return state.keyDialog.open ? <KeyDialog /> : null;
}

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
      <DialogHost />
    </AssistantProvider>
  );
}
