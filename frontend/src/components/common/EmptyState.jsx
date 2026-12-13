import { Utensils } from "lucide-react";

export default function EmptyState({
  icon: Icon = Utensils,
  title = "Nothing here yet",
  description = "",
  action = null,
}) {
  return (
    <div className="bg-white border border-border rounded-2xl p-10 text-center max-w-md mx-auto">
      <div className="w-12 h-12 rounded-2xl bg-cream text-primary flex items-center justify-center mx-auto mb-4">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="font-heading text-lg font-bold text-charcoal mb-1.5">{title}</h3>
      {description && <p className="text-sm text-muted mb-5 leading-relaxed">{description}</p>}
      {action}
    </div>
  );
}
