import type { Goal } from "@/types/user";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/** What the client shares with the assistant. Kept small and non-sensitive. */
export interface AssistantContext {
  name?: string;
  goal: Goal;
  personalized: boolean;
  targets: { calories: number; protein: number; carbs: number; fat: number };
  today: { calories: number; protein: number; carbs: number; fat: number };
  weightKg?: number | null;
  /** the product the user is looking at, if any */
  product?: {
    name: string;
    calories: number | null;
    protein: number | null;
    sugar: number | null;
    basis: string;
    nutriScore: string | null;
  } | null;
}

export interface AssistantRequest {
  messages: ChatMessage[];
  context: AssistantContext;
}

export interface AssistantReply {
  content: string;
  /** e.g. "mock" or a model id; shown in dev only */
  provider: string;
}

/**
 * Any assistant backend implements this. A provider backed by a real AI model
 * must call a server you control, so its API key never ships inside the app.
 */
export interface AssistantProvider {
  name: string;
  reply(request: AssistantRequest): Promise<AssistantReply>;
}
