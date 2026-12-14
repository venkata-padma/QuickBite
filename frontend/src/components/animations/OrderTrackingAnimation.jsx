import { motion } from "framer-motion";
import { Bike, Check } from "lucide-react";
import { ORDER_STATUS_STEPS } from "../../utils/constants.js";
import { EASE_PREMIUM } from "./MotionPrimitives.jsx";

const TRACKING_LABELS = {
  PENDING: "Order Placed",
  CONFIRMED: "Restaurant Confirmed",
  PREPARING: "Preparing Food",
  READY_FOR_PICKUP: "Ready for Pickup",
  PICKED_UP: "Picked Up",
  OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered",
};

export default function OrderTrackingAnimation({ status, statusHistory = [] }) {
  if (status === "CANCELLED" || status === "REJECTED") {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 font-medium"
      >
        This order was {status.toLowerCase()}.
      </motion.div>
    );
  }

  const currentIdx = Math.max(0, ORDER_STATUS_STEPS.indexOf(status));
  const progressPct = (currentIdx / (ORDER_STATUS_STEPS.length - 1)) * 100;
  const isMoving = ["PICKED_UP", "OUT_FOR_DELIVERY"].includes(status);

  return (
    <div className="space-y-5">
      <div className="hidden sm:block relative pt-6 pb-2">
        <div className="relative h-1.5 bg-cream border border-border rounded-full mx-6">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.65, ease: EASE_PREMIUM }}
            className="h-full bg-success rounded-full"
          />

          <motion.div
            initial={{ left: "0%" }}
            animate={{ left: `${progressPct}%` }}
            transition={{ duration: 0.65, ease: EASE_PREMIUM }}
            className="absolute -top-6 -translate-x-1/2"
          >
            <motion.div
              animate={isMoving ? { y: [0, -2, 0] } : { y: 0 }}
              transition={
                isMoving
                  ? { repeat: Infinity, duration: 0.9, ease: "easeInOut" }
                  : undefined
              }
              className="w-8 h-8 rounded-full bg-white border border-border shadow-md flex items-center justify-center text-primary"
              title={`Current status: ${TRACKING_LABELS[status] || status}`}
            >
              <Bike className="w-4 h-4" />
            </motion.div>
          </motion.div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-7 gap-3">
        {ORDER_STATUS_STEPS.map((step, idx) => {
          const completed = idx <= currentIdx;
          const isCurrent = idx === currentIdx;
          const historyEntry = statusHistory.find((h) => h.status === step);

          return (
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.04, ease: EASE_PREMIUM }}
              className="flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2"
            >
              <motion.div
                animate={isCurrent && status !== "DELIVERED" ? { scale: [1, 1.12, 1] } : { scale: 1 }}
                transition={
                  isCurrent && status !== "DELIVERED"
                    ? { repeat: Infinity, duration: 2, ease: "easeInOut" }
                    : undefined
                }
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border transition-colors shrink-0 ${
                  completed
                    ? "bg-success text-white border-success shadow-sm"
                    : "bg-cream text-muted border-border"
                } ${isCurrent ? "ring-4 ring-success/20" : ""}`}
              >
                {completed ? <Check className="w-4 h-4" /> : idx + 1}
              </motion.div>
              <div>
                <p
                  className={`text-xs font-semibold ${
                    completed ? "text-charcoal" : "text-muted"
                  }`}
                >
                  {TRACKING_LABELS[step] || step}
                </p>
                {historyEntry?.timestamp && (
                  <p className="text-[10px] text-muted mt-0.5">
                    {new Date(historyEntry.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
