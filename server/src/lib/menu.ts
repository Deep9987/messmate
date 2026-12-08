import type { MealType } from "./config.js";

/** Default weekly menu: index = day of week (0 = Sunday) */
export const DEFAULT_MENU: Record<MealType, { main: string; items: string }>[] = [
  {
    breakfast: { main: "Chole Bhature", items: "Chole, Bhature, Onion salad, Lassi" },
    lunch: { main: "Veg Biryani", items: "Veg Biryani, Raita, Mirchi ka salan, Gulab jamun" },
    dinner: { main: "Paneer Butter Masala", items: "Paneer butter masala, Dal, Butter roti, Rice" },
  },
  {
    breakfast: { main: "Poha", items: "Poha, Sev, Boiled egg / Banana, Tea" },
    lunch: { main: "Rajma Chawal", items: "Rajma, Jeera rice, Roti, Salad, Curd" },
    dinner: { main: "Mix Veg & Dal", items: "Mix veg, Dal tadka, Roti, Rice" },
  },
  {
    breakfast: { main: "Idli Sambar", items: "Idli, Sambar, Coconut chutney, Coffee" },
    lunch: { main: "Kadhi Pakora", items: "Kadhi pakora, Rice, Aloo jeera, Roti" },
    dinner: { main: "Chicken Curry", items: "Chicken curry / Paneer bhurji, Dal, Roti, Rice" },
  },
  {
    breakfast: { main: "Aloo Paratha", items: "Aloo paratha, Curd, Pickle, Tea" },
    lunch: { main: "Chole Rice", items: "Chole, Rice, Roti, Salad" },
    dinner: { main: "Lauki Chana Dal", items: "Lauki chana dal, Bhindi fry, Roti, Rice" },
  },
  {
    breakfast: { main: "Upma", items: "Upma, Chutney, Banana, Tea" },
    lunch: { main: "Dal Makhani", items: "Dal makhani, Jeera rice, Roti, Salad" },
    dinner: { main: "Egg Curry", items: "Egg curry / Aloo matar, Dal, Roti, Rice" },
  },
  {
    breakfast: { main: "Masala Dosa", items: "Masala dosa, Sambar, Chutney, Coffee" },
    lunch: { main: "Mix Veg & Dal", items: "Mix veg, Dal fry, Rice, Roti" },
    dinner: { main: "Kadai Paneer", items: "Kadai paneer, Dal, Roti, Rice, Kheer" },
  },
  {
    breakfast: { main: "Bread Omelette", items: "Bread omelette / Bread jam, Cornflakes, Milk" },
    lunch: { main: "Aloo Gobhi & Dal", items: "Aloo gobhi, Arhar dal, Rice, Roti" },
    dinner: { main: "Pav Bhaji", items: "Pav bhaji, Onion, Lemon, Masala chaas" },
  },
];
