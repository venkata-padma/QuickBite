/**
 * Resolves a realistic culinary preparation/plating MP4 clip for a dish.
 * Prefers a restaurant-saved `food.videoUrl`, and otherwise matches the dish
 * name, category, or tags to local lightweight clips in `/videos/*.mp4`.
 */
export const getDishVideoUrl = (food) => {
  if (!food) return "/videos/curry-wok.mp4";
  if (food.videoUrl && typeof food.videoUrl === "string" && food.videoUrl.trim()) {
    return food.videoUrl.trim();
  }

  const haystack = `${food.name || ""} ${food.category?.name || ""} ${(food.tags || []).join(" ")}`.toLowerCase();

  if (/(pizza|margherita|pepperoni|calzone|flatbread|crust)/.test(haystack)) {
    return "/videos/pizza-serve.mp4";
  }
  if (/(burger|slider|patty|sandwich|bun|wrap|fries)/.test(haystack)) {
    return "/videos/burger.mp4";
  }
  if (/(steak|grill|kebab|tikka|tandoori|roast|bbq|cutlet|butter)/.test(haystack)) {
    return "/videos/grill-butter.mp4";
  }
  if (/(coffee|latte|espresso|chai|tea|drink|shake|beverage|juice|mocha|cappuccino)/.test(haystack)) {
    return "/videos/coffee.mp4";
  }
  if (/(dessert|cake|tiramisu|brownie|sweet|gulab|halwa|pastry|chocolate|ice|waffle|mousse)/.test(haystack)) {
    return "/videos/dessert.mp4";
  }
  if (/(curry|biryani|masala|wok|noodle|fried rice|pasta|ramen|thali|paneer|dal|bowl)/.test(haystack)) {
    return "/videos/curry-wok.mp4";
  }

  return "/videos/curry-wok.mp4";
};
