import { useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";

export const EASE_PREMIUM = [0.22, 1, 0.36, 1];

export const fadeInUp = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.42, ease: EASE_PREMIUM },
  },
};

export const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.03,
    },
  },
};

export const scalePop = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.35, ease: EASE_PREMIUM },
  },
};

/**
 * Subtle pointer-driven perspective depth container without artificial glare overlays.
 */
export function Tilt3DCard({ children, className = "", maxTilt = 4 }) {
  const prefersReducedMotion = useReducedMotion();
  const cardRef = useRef(null);

  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);

  const rotateX = useSpring(rotateXRaw, { stiffness: 200, damping: 24 });
  const rotateY = useSpring(rotateYRaw, { stiffness: 200, damping: 24 });

  const handleMouseMove = (e) => {
    if (prefersReducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    rotateYRaw.set((px - 0.5) * maxTilt * 2);
    rotateXRaw.set(-(py - 0.5) * maxTilt * 2);
  };

  const handleMouseLeave = () => {
    rotateXRaw.set(0);
    rotateYRaw.set(0);
  };

  return (
    <div style={{ perspective: 1100 }} className="h-full">
      <motion.div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={
          prefersReducedMotion
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: "preserve-3d",
              }
        }
        whileHover={prefersReducedMotion ? undefined : { y: -4 }}
        transition={{ duration: 0.24, ease: EASE_PREMIUM }}
        className={`relative h-full ${className}`}
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Smoothly interpolates numeric values (prices, totals, counts).
 */
export function AnimatedNumber({ value, formatter = (v) => Math.round(v) }) {
  const prefersReducedMotion = useReducedMotion();
  const numericValue = Number(value || 0);
  const [displayValue, setDisplayValue] = useState(numericValue);
  const prevRef = useRef(numericValue);

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplayValue(numericValue);
      prevRef.current = numericValue;
      return;
    }

    const controls = animate(prevRef.current, numericValue, {
      duration: 0.38,
      ease: EASE_PREMIUM,
      onUpdate: (latest) => setDisplayValue(latest),
    });

    prevRef.current = numericValue;
    return () => controls.stop();
  }, [numericValue, prefersReducedMotion]);

  return <span>{formatter(displayValue)}</span>;
}

/**
 * Reveals sections smoothly when scrolled into the viewport.
 */
export function ScrollReveal({ children, className = "", delay = 0 }) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, delay, ease: EASE_PREMIUM }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
