import "server-only";

import { mockProvider } from "./mockProvider";
import type { AssistantProvider } from "./types";

/**
 * Picks the assistant backend. Only the mock exists for the MVP.
 *
 * To add a real model: implement AssistantProvider in a new file (e.g.
 * claudeProvider.ts) that reads its API key from process.env on the server,
 * then return it here when ASSISTANT_PROVIDER matches. Nothing in the UI
 * needs to change.
 */
export function getAssistantProvider(): AssistantProvider {
  switch (process.env.ASSISTANT_PROVIDER) {
    default:
      return mockProvider;
  }
}

export type { AssistantContext, AssistantReply, AssistantRequest, ChatMessage } from "./types";
