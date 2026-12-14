import { motion } from "framer-motion";
import { EASE_PREMIUM } from "../animations/MotionPrimitives.jsx";

export default function FoodCategory({ categories = [], selected, onSelect }) {
  const options = [
    { id: "", label: "All Items" },
    ...categories.map((cat) => ({
      id: typeof cat === "string" ? cat : cat._id,
      label: typeof cat === "string" ? cat : cat.name,
    })),
  ];

  return (
    <div className="flex items-center gap-2.5 overflow-x-auto pb-2">
      {options.map((opt) => {
        const isActive = selected === opt.id;

        return (
          <button
            key={opt.id || "all"}
            type="button"
            onClick={() => onSelect(opt.id)}
            className={`relative px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap border transition-colors ${
              isActive
                ? "text-white border-primary"
                : "bg-white text-charcoal border-border hover:bg-cream"
            }`}
          >
            {isActive && (
              <motion.span
                layoutId="food-category-pill"
                transition={{ duration: 0.28, ease: EASE_PREMIUM }}
                className="absolute inset-0 rounded-full bg-primary"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
