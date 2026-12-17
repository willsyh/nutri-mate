import { GOAL_LABELS } from "@/lib/nutrition";

import type { AssistantContext, AssistantProvider, AssistantRequest } from "./types";

/**
 * Rule-based stand-in for an AI model. It reads the user's real numbers
 * (targets, today's intake, current product) so answers are useful, but it
 * only recognizes common nutrition questions.
 */

const r = Math.round;

function remaining(ctx: AssistantContext) {
  return {
    calories: r(ctx.targets.calories - ctx.today.calories),
    protein: r(ctx.targets.protein - ctx.today.protein),
    carbs: r(ctx.targets.carbs - ctx.today.carbs),
    fat: r(ctx.targets.fat - ctx.today.fat),
  };
}

const isGain = (goal: AssistantContext["goal"]) =>
  goal === "bulk" || goal === "lean_bulk" || goal === "gain_muscle";

function dinner(ctx: AssistantContext): string {
  const left = remaining(ctx);
  if (left.calories <= 150) {
    return `You're close to your ${ctx.targets.calories} kcal target already (${r(ctx.today.calories)} kcal so far). If you're hungry, consider something light and high in protein: a bowl of Greek yogurt, cottage cheese, or a broth-based soup with vegetables.`;
  }
  const proteinIdea =
    left.protein > 40
      ? `You still need about ${left.protein} g of protein, so build dinner around a solid protein source: chicken breast, fish, tofu or lean beef (roughly 150–200 g cooked).`
      : `Your protein is nearly covered (${r(ctx.today.protein)} of ${ctx.targets.protein} g), so dinner can be more balanced.`;
  const plate = isGain(ctx.goal)
    ? "Add a generous carb portion like rice, potatoes or pasta, plus vegetables and a little olive oil to help reach your surplus."
    : ctx.goal === "lose"
      ? "Fill half the plate with vegetables, add a fist-sized portion of carbs such as rice or potatoes, and keep added oils modest."
      : "Pair it with a portion of whole grains and plenty of vegetables.";
  return `You have about ${left.calories} kcal left today. ${proteinIdea} ${plate}`;
}

function proteinNeeds(ctx: AssistantContext): string {
  const weight = ctx.weightKg ? ` At ${ctx.weightKg} kg, that's` : " That's";
  const base = ctx.personalized
    ? `Your current target is ${ctx.targets.protein} g of protein a day for your ${GOAL_LABELS[ctx.goal].toLowerCase()} goal.${weight} roughly ${ctx.weightKg ? (ctx.targets.protein / ctx.weightKg).toFixed(1) : "1.6–2.2"} g per kg of body weight.`
    : "Many active adults aim for about 1.6–2.2 g of protein per kg of body weight. Complete Body Analysis and I'll calculate a target for you.";
  return `${base} Spreading it over 3–4 meals with 25–40 g each is a practical way to get there. So far today you've had ${r(ctx.today.protein)} g.`;
}

function productFit(ctx: AssistantContext, deficit: boolean): string {
  const p = ctx.product;
  if (!p) {
    return deficit
      ? "Open a product (scan it or search for it) and ask again, and I'll compare it with your calorie budget for today."
      : "Open a product (scan it or search for it) and ask again, and I'll look at how it fits your goal.";
  }
  const left = remaining(ctx);
  const parts: string[] = [];
  const kcal = p.calories !== null ? r(p.calories) : null;
  if (kcal !== null) parts.push(`${p.name} has ${kcal} kcal ${p.basis}.`);
  if (deficit || ctx.goal === "lose") {
    if (kcal !== null && kcal > left.calories && left.calories > 0) {
      parts.push(`That's more than the ${left.calories} kcal you have left today, so consider a smaller portion or saving it for another day.`);
    } else if (kcal !== null) {
      parts.push(`It fits within the ${Math.max(0, left.calories)} kcal you have left today.`);
    }
    if (p.sugar !== null && p.sugar > 15) parts.push(`It's relatively high in sugar (${r(p.sugar)} g), which may not keep you full for long.`);
    if (p.protein !== null && p.protein >= 15) parts.push(`The ${r(p.protein)} g of protein may help with fullness.`);
  } else {
    if (p.protein !== null && p.protein >= 15) {
      parts.push(`With ${r(p.protein)} g of protein, it can help contribute to your ${ctx.targets.protein} g target.`);
    } else if (p.protein !== null) {
      parts.push(`It's fairly low in protein (${r(p.protein)} g), so consider pairing it with a protein source.`);
    }
    if (isGain(ctx.goal) && kcal !== null && kcal >= 250) parts.push("The calories can help you reach your surplus.");
  }
  if (p.nutriScore) parts.push(`Its Nutri-Score is ${p.nutriScore.toUpperCase()}.`);
  return parts.join(" ") || "I don't have enough nutrition data for this product to say much. Check the label.";
}

function postWorkout(ctx: AssistantContext): string {
  const carbs = isGain(ctx.goal) ? "a good portion of carbs" : "some carbs";
  return `After training, a meal or snack with about 20–40 g of protein and ${carbs} within a couple of hours works well for most people. Ideas: Greek yogurt with fruit and oats, a chicken and rice bowl, eggs on toast, or a protein shake with a banana.`;
}

function fallback(ctx: AssistantContext): string {
  const left = remaining(ctx);
  return `I can help with meal ideas, protein needs, and whether a product fits your goal. Today you've had ${r(ctx.today.calories)} of ${ctx.targets.calories} kcal${left.calories > 0 ? `, with about ${left.calories} kcal left` : ""}. Try asking “What should I eat for dinner?” or “Is this product good for bulking?”`;
}

export const mockProvider: AssistantProvider = {
  name: "mock",
  async reply({ messages, context }: AssistantRequest) {
    const last = [...messages].reverse().find((m) => m.role === "user")?.content.toLowerCase() ?? "";
    let content: string;

    if (/(dinner|lunch|breakfast|what should i eat|meal idea|hungry)/.test(last)) {
      content = dinner(context);
    } else if (/(after|post).{0,10}(workout|training|gym)/.test(last)) {
      content = postWorkout(context);
    } else if (/protein/.test(last) && /(how much|need|target)/.test(last)) {
      content = proteinNeeds(context);
    } else if (/(deficit|diet|lose weight|cutting|cut)/.test(last)) {
      content = productFit(context, true);
    } else if (/(this|product|bulk|good for|eat this)/.test(last)) {
      content = productFit(context, false);
    } else if (/(calorie|kcal|left|remaining)/.test(last)) {
      const left = remaining(context);
      content =
        left.calories >= 0
          ? `You have about ${left.calories} kcal left today, plus ${Math.max(0, left.protein)} g protein, ${Math.max(0, left.carbs)} g carbs and ${Math.max(0, left.fat)} g fat.`
          : `You're about ${Math.abs(left.calories)} kcal over today's target. One day doesn't define progress; consider lighter, protein-forward choices for the rest of the day.`;
    } else {
      content = fallback(context);
    }

    return {
      content: `${content}\n\nThis is general information, not medical advice.`,
      provider: "mock",
    };
  },
};
