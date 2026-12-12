export function PaperSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      aria-label="Loading upcoming events"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-3xl bg-surface shadow-card overflow-hidden"
        >
          <div className="h-32 bg-sand" />
          <div className="p-5 space-y-3">
            <div className="h-4 w-24 rounded-full bg-sand" />
            <div className="h-6 w-4/5 rounded-lg bg-sand" />
            <div className="h-4 w-3/5 rounded-full bg-sand" />
            <div className="pt-4 border-t border-dashed border-sand flex items-center justify-between">
              <div className="h-7 w-24 rounded-lg bg-sand" />
              <div className="h-10 w-28 rounded-xl bg-sand" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
