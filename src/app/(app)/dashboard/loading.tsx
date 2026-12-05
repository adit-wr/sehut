export default function DashboardLoading() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="h-8 w-56 bg-slate-200" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 bg-slate-200 border border-slate-200" />
        ))}
      </div>
      <div className="h-40 bg-slate-200 border border-slate-200" />
      <div className="h-64 bg-slate-200 border border-slate-200" />
      <div className="h-64 bg-slate-200 border border-slate-200" />
    </div>
  );
}
