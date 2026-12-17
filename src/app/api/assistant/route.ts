import { getAssistantProvider, type AssistantRequest } from "@/services/assistant";

const MAX_MESSAGES = 20;
const MAX_LENGTH = 1000;

function isValid(body: unknown): body is AssistantRequest {
  if (!body || typeof body !== "object") return false;
  const b = body as Partial<AssistantRequest>;
  return (
    Array.isArray(b.messages) &&
    b.messages.length > 0 &&
    b.messages.every(
      (m) =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.length <= MAX_LENGTH * 4,
    ) &&
    !!b.context &&
    typeof b.context.targets?.calories === "number" &&
    typeof b.context.today?.calories === "number"
  );
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!isValid(body)) return Response.json({ error: "Invalid request." }, { status: 400 });

  const request: AssistantRequest = {
    messages: body.messages.slice(-MAX_MESSAGES).map((m) => ({
      role: m.role,
      content: m.content.slice(0, MAX_LENGTH),
    })),
    context: body.context,
  };

  try {
    const reply = await getAssistantProvider().reply(request);
    return Response.json(reply);
  } catch (err) {
    console.error("[api/assistant] provider error", err);
    return Response.json({ error: "The assistant is unavailable right now." }, { status: 503 });
  }
}
