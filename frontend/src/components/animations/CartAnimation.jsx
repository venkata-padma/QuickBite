import { AnimatePresence, motion } from "framer-motion";
import { ShoppingBag } from "lucide-react";
import { EASE_PREMIUM } from "./MotionPrimitives.jsx";

export function CartItemMotion({ children }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -24, scale: 0.96 }}
      transition={{ duration: 0.28, ease: EASE_PREMIUM }}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedQuantityValue({ value, className = "text-sm font-bold text-charcoal" }) {
  return (
    <div className="min-w-[28px] text-center overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: -8, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 8, opacity: 0 }}
          transition={{ duration: 0.16 }}
          className={`inline-block px-1 ${className}`}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}

export function EmptyCartVisual() {
  return (
    <motion.div
      animate={{ y: [0, -6, 0] }}
      transition={{ repeat: Infinity, duration: 3.4, ease: "easeInOut" }}
      className="w-20 h-20 rounded-full bg-cream border border-border text-primary flex items-center justify-center mx-auto mb-5 shadow-inner"
    >
      <ShoppingBag className="w-9 h-9" />
    </motion.div>
  );
}
