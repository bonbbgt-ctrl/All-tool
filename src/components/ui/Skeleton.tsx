import { cn } from '../../lib/cn';

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('tn-skeleton rounded-md', className)} />;
}

export function ToolGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3.5 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="tn-surface flex flex-row items-center gap-3 p-3 sm:flex-col sm:items-stretch sm:gap-0 sm:p-4"
        >
          <Skeleton className="h-10 w-10 shrink-0 rounded-lg sm:mb-3 sm:h-9 sm:w-9" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-3.5 w-2/3" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="hidden h-3 w-4/5 sm:block" />
          </div>
        </div>
      ))}
    </div>
  );
}
