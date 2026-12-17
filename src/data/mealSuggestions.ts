import type { Goal, MealType } from "@/types/user";

export interface MealSuggestion {
  mealType: MealType;
  name: string;
  description: string;
  calories: number;
  protein: number;
}

/** Example meals per goal. Approximate values, meant as ideas rather than prescriptions. */
export const MEAL_SUGGESTIONS: Record<Goal, MealSuggestion[]> = {
  lose: [
    { mealType: "breakfast", name: "Greek yogurt bowl", description: "200 g 0% Greek yogurt, berries, 20 g oats", calories: 260, protein: 24 },
    { mealType: "lunch", name: "Chicken salad wrap", description: "Whole-wheat wrap, grilled chicken, lots of greens, light dressing", calories: 420, protein: 38 },
    { mealType: "dinner", name: "Salmon & roasted vegetables", description: "130 g salmon, broccoli, peppers, 100 g potatoes", calories: 480, protein: 34 },
    { mealType: "snack", name: "Cottage cheese & cucumber", description: "150 g cottage cheese with cucumber sticks", calories: 150, protein: 18 },
  ],
  maintain: [
    { mealType: "breakfast", name: "Eggs on toast", description: "2 eggs, 2 slices whole-grain toast, tomato", calories: 400, protein: 22 },
    { mealType: "lunch", name: "Rice & bean bowl", description: "Brown rice, black beans, corn, avocado, salsa", calories: 600, protein: 22 },
    { mealType: "dinner", name: "Chicken stir-fry", description: "Chicken thigh, mixed vegetables, noodles, soy-ginger sauce", calories: 650, protein: 40 },
    { mealType: "snack", name: "Apple & peanut butter", description: "1 apple, 1 tbsp peanut butter", calories: 190, protein: 4 },
  ],
  gain_muscle: [
    { mealType: "breakfast", name: "Protein oats", description: "60 g oats, milk, 1 scoop whey, banana", calories: 520, protein: 40 },
    { mealType: "lunch", name: "Turkey & quinoa bowl", description: "Lean turkey mince, quinoa, roasted vegetables", calories: 620, protein: 45 },
    { mealType: "dinner", name: "Lean beef & potatoes", description: "150 g lean beef, potatoes, green beans", calories: 650, protein: 45 },
    { mealType: "snack", name: "Skyr & granola", description: "200 g skyr, 30 g granola", calories: 260, protein: 24 },
  ],
  lean_bulk: [
    { mealType: "breakfast", name: "Omelette & toast", description: "3-egg omelette, cheese, 2 slices toast, fruit", calories: 620, protein: 35 },
    { mealType: "lunch", name: "Chicken burrito bowl", description: "Chicken, rice, beans, cheese, salsa", calories: 750, protein: 50 },
    { mealType: "dinner", name: "Salmon pasta", description: "Salmon, whole-wheat pasta, spinach, light cream sauce", calories: 780, protein: 45 },
    { mealType: "snack", name: "Shake & banana", description: "Whey shake with milk, banana", calories: 350, protein: 32 },
  ],
  bulk: [
    { mealType: "breakfast", name: "Big breakfast plate", description: "3 eggs, toast, avocado, yogurt with honey", calories: 850, protein: 40 },
    { mealType: "lunch", name: "Beef rice bowl", description: "Beef, large portion of rice, vegetables, sesame oil", calories: 950, protein: 50 },
    { mealType: "dinner", name: "Chicken pasta bake", description: "Chicken, pasta, tomato sauce, mozzarella", calories: 900, protein: 55 },
    { mealType: "snack", name: "Mass shake", description: "Milk, oats, whey, peanut butter, banana", calories: 700, protein: 45 },
  ],
};
