import { mockProvider } from "./mockProvider";
import type { AssistantProvider, AssistantReply, AssistantRequest } from "./types";

const MAX_MESSAGES = 20;
const MAX_LENGTH = 1000;

/**
 * Picks the assistant backend. Only the rule-based mock exists, and it runs
 * inside the app, so it needs no server.
 *
 * To add a real model, don't call it from here with an API key: anything in
 * the app can be read by whoever has the APK. Put the key behind a small
 * server endpoint, implement AssistantProvider as a client that calls that
 * endpoint, and return it here. Nothing in the UI needs to change.
 */
export function getAssistantProvider(): AssistantProvider {
  return mockProvider;
}

/** Trims history and message length before handing a request to the provider. */
export function askAssistant({ messages, context }: AssistantRequest): Promise<AssistantReply> {
  return getAssistantProvider().reply({
    messages: messages.slice(-MAX_MESSAGES).map((m) => ({
      role: m.role,
      content: m.content.slice(0, MAX_LENGTH),
    })),
    context,
  });
}

export type { AssistantContext, AssistantReply, AssistantRequest, ChatMessage } from "./types";
