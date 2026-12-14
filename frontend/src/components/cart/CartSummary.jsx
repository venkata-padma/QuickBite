import { formatCurrency } from "../../utils/formatCurrency.js";
import { AnimatedNumber } from "../animations/MotionPrimitives.jsx";

export default function CartSummary({ summary, action = null }) {
  return (
    <div className="bg-white border border-border rounded-2xl p-6 shadow-sm">
      <h3 className="font-heading text-lg font-bold text-charcoal mb-4">Bill Summary</h3>

      <div className="space-y-3 text-sm">
        <div className="flex items-center justify-between text-muted">
          <span>Item Subtotal</span>
          <span className="font-medium text-charcoal">
            <AnimatedNumber value={summary.subtotal} formatter={formatCurrency} />
          </span>
        </div>
        <div className="flex items-center justify-between text-muted">
          <span>Delivery Charge</span>
          <span className="font-medium text-charcoal">
            {summary.deliveryFee === 0 ? (
              "Free"
            ) : (
              <AnimatedNumber value={summary.deliveryFee} formatter={formatCurrency} />
            )}
          </span>
        </div>
        <div className="flex items-center justify-between text-muted">
          <span>Taxes & Charges (5%)</span>
          <span className="font-medium text-charcoal">
            <AnimatedNumber value={summary.tax} formatter={formatCurrency} />
          </span>
        </div>

        <div className="pt-3 border-t border-border flex items-center justify-between">
          <span className="font-heading text-base font-bold text-charcoal">Total Payable</span>
          <span className="font-heading text-lg font-bold text-primary">
            <AnimatedNumber value={summary.totalAmount} formatter={formatCurrency} />
          </span>
        </div>
      </div>

      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
