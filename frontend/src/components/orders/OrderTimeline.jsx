import { Check } from "lucide-react";
import { ORDER_STATUS_META, ORDER_STATUS_STEPS } from "../../utils/constants.js";

export default function OrderTimeline({ status, statusHistory = [] }) {
  if (status === "CANCELLED" || status === "REJECTED") {
    return (
      <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 font-medium">
        This order was {status.toLowerCase()}.
      </div>
    );
  }

  const currentIdx = ORDER_STATUS_STEPS.indexOf(status);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-7 gap-3">
        {ORDER_STATUS_STEPS.map((step, idx) => {
          const completed = idx <= currentIdx;
          const isCurrent = idx === currentIdx;
          const historyEntry = statusHistory.find((h) => h.status === step);

          return (
            <div key={step} className="flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border transition-colors shrink-0 ${
                  completed
                    ? "bg-success text-white border-success"
                    : "bg-cream text-muted border-border"
                } ${isCurrent ? "ring-4 ring-success/20" : ""}`}
              >
                {completed ? <Check className="w-4 h-4" /> : idx + 1}
              </div>
              <div>
                <p
                  className={`text-xs font-semibold ${
                    completed ? "text-charcoal" : "text-muted"
                  }`}
                >
                  {ORDER_STATUS_META[step]?.label || step}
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
            </div>
          );
        })}
      </div>
    </div>
  );
}
