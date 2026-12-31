export function ToolNovaLogo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="26"
        height="26"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="28" height="28" rx="7" fill="#2563EB" />
        <path
          d="M8.25 10H19.75M14 10V19.75"
          stroke="white"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="19.25" cy="18.25" r="2.25" fill="#67E8F9" />
      </svg>
      <span className="text-[17px] font-semibold tracking-tight text-slate-900 dark:text-white">
        ToolNova
      </span>
    </span>
  );
}
