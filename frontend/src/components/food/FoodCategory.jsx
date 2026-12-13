export default function FoodCategory({ categories = [], selected, onSelect }) {
  return (
    <div className="flex items-center gap-2.5 overflow-x-auto pb-2">
      <button
        type="button"
        onClick={() => onSelect("")}
        className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap border transition-colors ${
          !selected
            ? "bg-primary text-white border-primary"
            : "bg-white text-charcoal border-border hover:bg-cream"
        }`}
      >
        All Items
      </button>
      {categories.map((cat) => {
        const id = typeof cat === "string" ? cat : cat._id;
        const label = typeof cat === "string" ? cat : cat.name;
        const isActive = selected === id;

        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(id)}
            className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap border transition-colors ${
              isActive
                ? "bg-primary text-white border-primary"
                : "bg-white text-charcoal border-border hover:bg-cream"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
