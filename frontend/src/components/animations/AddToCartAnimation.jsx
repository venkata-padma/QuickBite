import { AnimatePresence, motion } from "framer-motion";
import { FALLBACK_FOOD_IMAGE } from "../../utils/constants.js";
import { EASE_PREMIUM } from "./MotionPrimitives.jsx";

/**
 * Renders curved-arc flying food thumbnails moving from the selected dish toward the Navbar cart icon.
 */
export default function AddToCartAnimation({ flyingItems = [] }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden" aria-hidden="true">
      <AnimatePresence>
        {flyingItems.map((item) => {
          const midX = (item.startX + item.targetX) / 2;
          const midY = Math.min(item.startY, item.targetY) - 85;

          return (
            <motion.img
              key={item.id}
              src={item.image || FALLBACK_FOOD_IMAGE}
              alt=""
              initial={{
                position: "fixed",
                left: item.startX - 26,
                top: item.startY - 26,
                width: 52,
                height: 52,
                scale: 1,
                opacity: 0.96,
                borderRadius: "9999px",
              }}
              animate={{
                left: [item.startX - 26, midX - 20, item.targetX - 14],
                top: [item.startY - 26, midY - 20, item.targetY - 14],
                scale: [1, 0.85, 0.28],
                opacity: [0.98, 0.92, 0.12],
              }}
              exit={{ opacity: 0 }}
              transition={{
                duration: 0.6,
                ease: EASE_PREMIUM,
                times: [0, 0.45, 1],
              }}
              className="object-cover border-2 border-white shadow-xl"
            />
          );
        })}
      </AnimatePresence>
    </div>
  );
}
