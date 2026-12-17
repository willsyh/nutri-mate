"use client";

import { Loader2, MessageCircleHeart, SendHorizontal } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useTodayNutrition } from "@/hooks/useTodayNutrition";
import { cn } from "@/lib/utils";
import { useViewedProduct } from "@/lib/viewContext";
import type { AssistantContext, ChatMessage } from "@/services/assistant/types";

const SUGGESTIONS = [
  "What should I eat for dinner?",
  "Is this product good for bulking?",
  "How much protein do I need?",
  "Can I eat this during a calorie deficit?",
  "What should I eat after workout?",
];

export function AIChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const today = useTodayNutrition();
  const product = useViewedProduct();
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || sending) return;
    const next: ChatMessage[] = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    setError(null);
    setSending(true);

    const context: AssistantContext = {
      name: today.profile?.name || undefined,
      goal: today.profile?.goal ?? "maintain",
      personalized: today.personalized,
      targets: today.targets,
      today: today.totals,
      weightKg: today.profile?.weightKg ?? null,
      product,
    };

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next, context }),
      });
      if (!res.ok) throw new Error("bad status");
      const data = (await res.json()) as { content: string };
      setMessages((m) => [...m, { role: "assistant", content: data.content }]);
    } catch {
      setError("NutriMate couldn't answer just now. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void send(input);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed right-4 bottom-24 z-40 flex [body:has([data-sticky-action])_&]:bottom-[calc(8.5rem+env(safe-area-inset-bottom))] md:[body:has([data-sticky-action])_&]:bottom-8 h-12 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white shadow-lg shadow-ink/25 transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/60 md:right-8 md:bottom-8"
      >
        <MessageCircleHeart className="size-5" aria-hidden />
        Ask NutriMate
      </button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full gap-0 sm:max-w-md data-[side=right]:sm:max-w-md">
          <SheetHeader className="border-b border-border">
            <SheetTitle className="font-heading text-lg font-bold">Ask NutriMate</SheetTitle>
            <SheetDescription>
              {product ? `Looking at: ${product.name}` : "Questions about food, targets and your day."}
            </SheetDescription>
          </SheetHeader>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {messages.length === 0 && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">Try one of these:</p>
                <div className="flex flex-col items-start gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void send(s)}
                      className="rounded-2xl bg-muted px-3.5 py-2 text-left text-sm transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m, i) => (
              <div
                key={i}
                className={cn(
                  "max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                  m.role === "user" ? "ml-auto bg-primary text-primary-foreground" : "bg-muted text-foreground",
                )}
              >
                {m.content}
              </div>
            ))}
            {sending && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
                <Loader2 className="size-4 animate-spin" aria-hidden /> Thinking…
              </div>
            )}
            {error && (
              <p role="alert" className="rounded-2xl bg-warn-soft px-3.5 py-2.5 text-sm text-warn">
                {error}
              </p>
            )}
          </div>

          <form onSubmit={onSubmit} className="flex gap-2 border-t border-border p-3">
            <label htmlFor="assistant-input" className="sr-only">
              Your question
            </label>
            <input
              id="assistant-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={500}
              placeholder="Ask about food or your targets"
              className="h-11 min-w-0 flex-1 rounded-xl border border-input bg-card px-3.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
            />
            <Button type="submit" size="icon" className="size-11" disabled={!input.trim() || sending} aria-label="Send">
              <SendHorizontal />
            </Button>
          </form>
          <p className="px-4 pb-3 text-[11px] text-muted-foreground">
            Sample answers for now, based on your logged data. Not medical advice.
          </p>
        </SheetContent>
      </Sheet>
    </>
  );
}
