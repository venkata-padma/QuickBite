import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { formatCurrency } from "../../utils/formatCurrency.js";
import OrderStatus from "./OrderStatus.jsx";

export default function OrderCard({ order, linkTo }) {
  return (
    <div className="bg-white border border-border rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-border">
        <div>
          <p className="text-xs font-semibold text-primary">{order.orderNumber}</p>
          <h4 className="font-heading text-base font-bold text-charcoal mt-0.5">
            {order.restaurant?.name || "Restaurant"}
          </h4>
          <p className="text-xs text-muted mt-0.5">
            {new Date(order.createdAt).toLocaleString()}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <OrderStatus status={order.status} />
          <span className="text-xs text-muted">
            Payment:{" "}
            <strong className="text-charcoal">
              {order.paymentMethod} ({order.paymentStatus})
            </strong>
          </span>
        </div>
      </div>

      <div className="py-3 text-sm text-charcoal space-y-1">
        {order.items?.slice(0, 3).map((item, idx) => (
          <div key={idx} className="flex justify-between text-xs sm:text-sm">
            <span className="text-muted">
              {item.quantity} × <span className="text-charcoal">{item.name}</span>
            </span>
            <span className="font-medium">{formatCurrency(item.subtotal)}</span>
          </div>
        ))}
        {order.items?.length > 3 && (
          <p className="text-xs text-muted">+{order.items.length - 3} more items</p>
        )}
      </div>

      <div className="pt-3 border-t border-border flex items-center justify-between">
        <div>
          <span className="text-xs text-muted">Total: </span>
          <span className="font-heading text-base font-bold text-charcoal">
            {formatCurrency(order.totalAmount)}
          </span>
        </div>

        {linkTo && (
          <Link
            to={linkTo}
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            Track Order
            <ArrowRight className="w-4 h-4" />
          </Link>
        )}
      </div>
    </div>
  );
}
