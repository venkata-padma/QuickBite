export default function Loader({ label = "Loading...", fullScreen = false, count = 0 }) {
  if (count > 0) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            className="bg-white border border-border rounded-2xl overflow-hidden animate-pulse"
          >
            <div className="h-44 bg-cream" />
            <div className="p-4 space-y-3">
              <div className="h-4 bg-cream rounded w-2/3" />
              <div className="h-3 bg-cream rounded w-1/2" />
              <div className="h-3 bg-cream rounded w-1/3" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const inner = (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <div className="w-8 h-8 rounded-full border-3 border-primary/25 border-t-primary animate-spin" />
      <p className="text-sm text-muted font-medium">{label}</p>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center">{inner}</div>
    );
  }

  return inner;
}
