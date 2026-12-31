import type { Locale } from '../../types';
import type { AdminOverviewStats } from './types';

export function AdminGrowthChart({
  series,
  locale,
}: {
  series: AdminOverviewStats['growthSeries'];
  locale: Locale;
}) {
  const maxVal = Math.max(
    1,
    ...series.flatMap((d) => [d.newUsers, d.toolUsage]),
  );
  const totalUsers = series.reduce((sum, d) => sum + d.newUsers, 0);
  const totalUsage = series.reduce((sum, d) => sum + d.toolUsage, 0);

  const slotWidth = 34;
  const padX = 12;
  const chartWidth = Math.max(1, series.length) * slotWidth + padX * 2;
  const chartHeight = 162;
  const plotBottom = 130;
  const plotHeight = 108;
  const lastIdx = series.length - 1;

  const shouldShowDesktopLabel = (idx: number) => {
    if (idx === 0 || idx === lastIdx) return true;
    return idx % 2 === 0 && lastIdx - idx >= 2;
  };

  const shouldShowMobileLabel = (idx: number) => {
    if (idx === 0 || idx === lastIdx) return true;
    return idx % 4 === 0 && lastIdx - idx >= 2;
  };

  return (
    <div className="tn-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {locale === 'vi' ? 'Tăng trưởng 14 ngày gần nhất' : '14-day growth'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {locale === 'vi'
              ? 'Số liệu trực tiếp từ bảng profiles và tool_usage trong PostgreSQL.'
              : 'Live series queried from profiles and tool_usage in PostgreSQL.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="h-2.5 w-2.5 rounded-sm bg-blue-600 dark:bg-blue-500" />
            {locale === 'vi' ? 'Người dùng mới' : 'New users'} ({totalUsers})
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
            {locale === 'vi' ? 'Lượt sử dụng' : 'Usage'} ({totalUsage})
          </span>
        </div>
      </div>

      <div className="mt-5 w-full">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="h-auto max-h-48 w-full"
          role="img"
          aria-label={locale === 'vi' ? 'Biểu đồ tăng trưởng 14 ngày' : '14-day growth chart'}
        >
          {[0, 0.5, 1].map((ratio) => {
            const y = plotBottom - ratio * plotHeight;
            return (
              <line
                key={ratio}
                x1={padX}
                x2={chartWidth - padX}
                y1={y}
                y2={y}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeWidth={1}
                strokeDasharray={ratio === 0 ? undefined : '3 3'}
              />
            );
          })}
          {series.map((point, idx) => {
            const centerX = padX + idx * slotWidth + slotWidth / 2;
            const userH = Math.max(point.newUsers > 0 ? 4 : 0, (point.newUsers / maxVal) * plotHeight);
            const usageH = Math.max(point.toolUsage > 0 ? 4 : 0, (point.toolUsage / maxVal) * plotHeight);
            const shortLabel = point.date.slice(5);
            const desktopTick = shouldShowDesktopLabel(idx);
            const mobileTick = shouldShowMobileLabel(idx);
            return (
              <g key={point.date}>
                <rect
                  x={centerX - 10}
                  y={plotBottom - userH}
                  width={9}
                  height={userH}
                  rx={2}
                  className="fill-blue-600 dark:fill-blue-500"
                >
                  <title>
                    {point.date}: {point.newUsers} {locale === 'vi' ? 'người dùng mới' : 'new users'}
                  </title>
                </rect>
                <rect
                  x={centerX + 1}
                  y={plotBottom - usageH}
                  width={9}
                  height={usageH}
                  rx={2}
                  className="fill-emerald-500"
                >
                  <title>
                    {point.date}: {point.toolUsage} {locale === 'vi' ? 'lượt sử dụng' : 'usage events'}
                  </title>
                </rect>
                {desktopTick ? (
                  <text
                    x={centerX}
                    y={150}
                    textAnchor="middle"
                    className={`${mobileTick ? '' : 'hidden sm:block '}fill-slate-500 text-[10px] dark:fill-slate-400`}
                  >
                    {shortLabel}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
