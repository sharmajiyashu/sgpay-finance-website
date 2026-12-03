export function PendingCountBadge({
  count,
  className = "",
}: {
  count?: number;
  className?: string;
}) {
  if (!count || count <= 0) return null;

  return (
    <span
      className={`inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-bold leading-none text-slate-900 ${className}`}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
