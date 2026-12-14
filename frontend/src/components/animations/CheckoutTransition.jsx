import { AnimatePresence, motion } from "framer-motion";
import { EASE_PREMIUM } from "./MotionPrimitives.jsx";

export function CheckoutStepTransition({ stepKey, children }) {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={stepKey}
        initial={{ opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 16 }}
        transition={{ duration: 0.26, ease: EASE_PREMIUM }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

export function OrderSuccessCheckmark() {
  return (
    <div className="w-16 h-16 rounded-full bg-success/15 text-success flex items-center justify-center mx-auto">
      <svg
        className="w-9 h-9"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
      >
        <motion.path
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.55, ease: EASE_PREMIUM }}
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M5 13l4 4L19 7"
        />
      </svg>
    </div>
  );
}
