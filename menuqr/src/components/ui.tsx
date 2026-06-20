export function Spinner({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-90"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-700 border-amber-200",
  preparing: "bg-sky-100 text-sky-700 border-sky-200",
  ready: "bg-emerald-100 text-emerald-700 border-emerald-200",
  completed: "bg-stone-100 text-stone-600 border-stone-200",
};

export function StatusPill({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border capitalize ${
        STATUS_STYLES[status] || "bg-stone-100 text-stone-600 border-stone-200"
      }`}
    >
      {status}
    </span>
  );
}
