import type { MealType } from "./format";

/** Food icon for each dish on the mess menu */
const DISH_ICON: Record<string, string> = {
  "Chole Bhature": "🫓",
  "Veg Biryani": "🍛",
  "Paneer Butter Masala": "🧀",
  Poha: "🍚",
  "Rajma Chawal": "🫘",
  "Mix Veg & Dal": "🥦",
  "Idli Sambar": "🍥",
  "Kadhi Pakora": "🥣",
  "Chicken Curry": "🍗",
  "Aloo Paratha": "🫓",
  "Chole Rice": "🍛",
  "Lauki Chana Dal": "🥒",
  Upma: "🥣",
  "Dal Makhani": "🍲",
  "Egg Curry": "🥚",
  "Masala Dosa": "🌯",
  "Kadai Paneer": "🧀",
  "Bread Omelette": "🍳",
  "Aloo Gobhi & Dal": "🥔",
  "Aloo Tikki & Tea": "🥟",
  "Biscuit & Coffee": "☕",
  "Poha & Tea": "🍚",
  "Vada Pao & Tea": "🍔",
  "Cut Fruits": "🍉",
  "Idli & Sambhar": "🍥",
  "Samosa & Tea": "🥟",
  "Pav Bhaji": "🍞",
};

const KEYWORDS: [RegExp, string][] = [
  [/samosa|tikki|vada/i, "🥟"],
  [/fruit|banana/i, "🍉"],
  [/biscuit|cookie/i, "🍪"],
  [/paneer/i, "🧀"],
  [/chicken/i, "🍗"],
  [/egg|omelette/i, "🥚"],
  [/biryani|pulao/i, "🍛"],
  [/paratha|roti|puri|bhature|naan/i, "🫓"],
  [/dosa|uttapam/i, "🌯"],
  [/idli/i, "🍥"],
  [/rice|chawal|poha/i, "🍚"],
  [/rajma|chole|chana/i, "🫘"],
  [/dal|kadhi|sambar|soup/i, "🍲"],
  [/aloo|potato/i, "🥔"],
  [/sweet|kheer|halwa|jamun/i, "🍮"],
];

const BY_MEAL: Record<MealType, string> = { breakfast: "☕", lunch: "🍛", snacks: "🥟", dinner: "🍲" };

export function dishIcon(dish: string, meal?: MealType) {
  if (DISH_ICON[dish]) return DISH_ICON[dish];
  for (const [re, icon] of KEYWORDS) if (re.test(dish)) return icon;
  return meal ? BY_MEAL[meal] : "🍽️";
}

/** Raw quantities the kitchen needs per plate (rough hostel averages) */
export const RATION: Record<MealType, { icon: string; item: string; perPlate: number; unit: string; digits?: number }[]> = {
  breakfast: [
    { icon: "🍽️", item: "Main item", perPlate: 0.2, unit: "kg", digits: 1 },
    { icon: "🍞", item: "Bread / pav", perPlate: 2, unit: "pcs" },
    { icon: "🥛", item: "Milk", perPlate: 0.15, unit: "L", digits: 1 },
    { icon: "🍌", item: "Fruit / eggs", perPlate: 1, unit: "pcs" },
  ],
  lunch: [
    { icon: "🫓", item: "Rotis", perPlate: 3, unit: "pcs" },
    { icon: "🍚", item: "Rice", perPlate: 0.08, unit: "kg", digits: 1 },
    { icon: "🍲", item: "Dal", perPlate: 0.15, unit: "L", digits: 1 },
    { icon: "🥗", item: "Sabzi", perPlate: 0.12, unit: "kg", digits: 1 },
  ],
  snacks: [
    { icon: "🥟", item: "Snack item", perPlate: 0.12, unit: "kg", digits: 1 },
    { icon: "☕", item: "Tea / Coffee", perPlate: 0.15, unit: "L", digits: 1 },
    { icon: "🍅", item: "Chutney", perPlate: 0.03, unit: "kg", digits: 2 },
  ],
  dinner: [
    { icon: "🫓", item: "Rotis", perPlate: 3, unit: "pcs" },
    { icon: "🍚", item: "Rice", perPlate: 0.07, unit: "kg", digits: 1 },
    { icon: "🍲", item: "Dal", perPlate: 0.15, unit: "L", digits: 1 },
    { icon: "🥗", item: "Sabzi", perPlate: 0.12, unit: "kg", digits: 1 },
  ],
};

export const MESS_TIMINGS: { meal: MealType; label: string; time: string; icon: string }[] = [
  { meal: "breakfast", label: "Breakfast", time: "7:50 – 8:50 AM", icon: "☕" },
  { meal: "lunch", label: "Lunch", time: "12:30 – 2:00 PM", icon: "🍛" },
  { meal: "snacks", label: "Snacks", time: "5:00 – 5:30 PM", icon: "🥟" },
  { meal: "dinner", label: "Dinner", time: "7:45 – 9:15 PM", icon: "🌙" },
];
