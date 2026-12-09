import type { MealType } from "./config.js";

/** Weekly menu from uploaded mess chart: index = day of week (0 = Sunday) */
export const DEFAULT_MENU: Record<MealType, { main: string; items: string }>[] = [
  {
    breakfast: { main: "Chole Bhature", items: "Chole Bhature, Ring Onion, Aachar, Tea, Sprouts" },
    lunch: { main: "Veg Biryani", items: "Veg Biryani / Veg Fried Rice, Brown Onion, Boondi Raita, Chatni" },
    snacks: { main: "Samosa & Tea", items: "Samosa, Tea" },
    dinner: { main: "Shahi Paneer & Egg Curry", items: "Egg Curry, Shahi Paneer, Chana Daal, Pulao, Roti, Salad" },
  },
  {
    breakfast: { main: "Aloo Paratha", items: "Aaloo Paratha, Dahi, Boiled Egg, Banana, Achar, Tea" },
    lunch: { main: "Rajma & Baigan Bharta", items: "Rajma, Baigan Bharta, Plain Rice, Roti, Salad, Boondi Raita" },
    snacks: { main: "Aloo Tikki & Tea", items: "Aaloo Tikki, Dahi, Sweet Chatni, Green Chatni with Onion, Tea" },
    dinner: { main: "Black Chana & Peas Pulao", items: "Black Chana, Patta Gobi Mattar, Peas Pulao, Roti, Salad, Hot Milk" },
  },
  {
    breakfast: { main: "Poori Bhaji & Poha", items: "Poori Bhaji, Masala Poha, Banana, Achar, Tea" },
    lunch: { main: "Daal Makhani", items: "Daal Makhani, Aloo Soyaben Matar Masala, Roti, Salad, Rice Kheer" },
    snacks: { main: "Biscuit & Coffee", items: "Biscuit, Cut Fruit, Coffee" },
    dinner: { main: "Besan Gatta & Rasgulla", items: "Besan Gatta, Malka Masoor, Rice, Roti, Salad, White Rasgulla" },
  },
  {
    breakfast: { main: "Paneer-Onion Paratha", items: "Paneer-Onion Paratha, Curd, Achar, Bread, Jam, Tea, Sprouts" },
    lunch: { main: "Mattar Mushroom & Dal", items: "Yellow Daal Tadka, Mattar Mushroom, Roti, Steamed Rice, Boondi Raita, Salad" },
    snacks: { main: "Poha & Tea", items: "Poha, Tea" },
    dinner: { main: "Mattar Paneer / Egg Curry", items: "Mattar Paneer / Egg Curry, Chana Daal, Jeera Rice, Roti, Salad" },
  },
  {
    breakfast: { main: "Pav Bhaji & Chana Chaat", items: "Pav Bhaji, Chana Chaat, Tea" },
    lunch: { main: "Kadhi Pakoda & Halwa", items: "Kadhi Pakoda, Aloo Jeera, Rice, Roti, Salad, Suji Halwa" },
    snacks: { main: "Vada Pao & Tea", items: "Vada Pao, Tea" },
    dinner: { main: "Chana Dal & Mix Veg", items: "Chana Dal Chilka, Mix Veg, Rice, Matar, Roti, Salad" },
  },
  {
    breakfast: { main: "Gobi Paratha", items: "Gobi Paratha, Aalu Black Chana Sabji, Boiled Egg, Aachar, Banana, Tea, Milk Dalia" },
    lunch: { main: "Chana Daal & Palak Saag", items: "Chana Daal, Palak Saag, Roti, Plain Rice, Salad, Boondi Raita" },
    snacks: { main: "Cut Fruits", items: "Cut Fruits" },
    dinner: { main: "Rajma & Fruit Custard", items: "Rajma, Seasonal Veg, Veg Pulao, Roti, Salad, Fruit Custard" },
  },
  {
    breakfast: { main: "Aloo Sandwich & Dalia", items: "Aaloo Sandwich, Cornflakes, Milk, Namkin Dalia, Tea" },
    lunch: { main: "Mix Daal & Arbi Masala", items: "Mix Daal, Arbi Masala, Boondi Raita, Rice, Roti, Salad" },
    snacks: { main: "Idli & Sambhar", items: "Idli, Sambhar, Coffee" },
    dinner: { main: "Dal Tadka, Bhindi & Laddu", items: "Yellow Daal Tadka, Bhindi, Jeera Rice, Roti, Salad, Motichoor Laddu" },
  },
];
