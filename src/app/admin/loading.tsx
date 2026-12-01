export default function AdminLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-48 bg-slate-200 rounded-lg" />
          <div className="h-4 w-72 bg-slate-100 rounded-md" />
        </div>
        <div className="h-10 w-36 bg-slate-200 rounded-xl" />
      </div>

      {/* Filter / search bar skeleton */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-wrap gap-3">
        <div className="h-10 flex-1 min-w-[200px] bg-slate-100 rounded-xl" />
        <div className="h-10 w-36 bg-slate-100 rounded-xl" />
        <div className="h-10 w-36 bg-slate-100 rounded-xl" />
      </div>

      {/* Content cards skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-5 w-20 bg-slate-100 rounded-full" />
              <div className="h-5 w-16 bg-slate-100 rounded-full" />
            </div>
            <div className="h-6 w-3/4 bg-slate-200 rounded-md" />
            <div className="h-4 w-full bg-slate-100 rounded-md" />
            <div className="h-4 w-2/3 bg-slate-100 rounded-md" />
            <div className="pt-2 flex gap-2">
              <div className="h-9 flex-1 bg-slate-100 rounded-xl" />
              <div className="h-9 w-9 bg-slate-100 rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
