import { ORDER_STATUS_META } from "../../utils/constants.js";

export default function OrderStatus({ status }) {
  const meta = ORDER_STATUS_META[status] || {
    label: status,
    color: "bg-cream text-charcoal border-border",
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${meta.color}`}
    >
      {meta.label}
    </span>
  );
}
