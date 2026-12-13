import { Minus, Plus, Trash2 } from "lucide-react";
import { FALLBACK_FOOD_IMAGE } from "../../utils/constants.js";
import { formatCurrency } from "../../utils/formatCurrency.js";

export default function CartItem({ item, onUpdateQuantity, onRemove, disabled = false }) {
  const food = item.food || {};
  const unitPrice =
    food.discountPrice !== null && food.discountPrice !== undefined
      ? food.discountPrice
      : food.price || 0;

  return (
    <div className="flex items-center gap-4 p-4 bg-white border border-border rounded-2xl">
      <img
        src={food.image || FALLBACK_FOOD_IMAGE}
        alt={food.name}
        className="w-20 h-20 rounded-xl object-cover bg-cream shrink-0"
      />

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h4 className="font-heading text-sm sm:text-base font-bold text-charcoal truncate">
              {food.name}
            </h4>
            <p className="text-xs text-muted mt-0.5">{formatCurrency(unitPrice)} each</p>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onRemove(food._id)}
            className="p-1.5 rounded-lg text-muted hover:text-red-600 hover:bg-red-50 transition-colors"
            aria-label={`Remove ${food.name}`}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <div className="inline-flex items-center rounded-xl border border-border bg-cream/60">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onUpdateQuantity(food._id, item.quantity - 1)}
              className="p-2 text-charcoal hover:text-primary disabled:opacity-50"
              aria-label="Decrease quantity"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-3 text-sm font-bold text-charcoal">{item.quantity}</span>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onUpdateQuantity(food._id, item.quantity + 1)}
              className="p-2 text-charcoal hover:text-primary disabled:opacity-50"
              aria-label="Increase quantity"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <span className="font-heading text-sm sm:text-base font-bold text-charcoal">
            {formatCurrency(unitPrice * item.quantity)}
          </span>
        </div>
      </div>
    </div>
  );
}
