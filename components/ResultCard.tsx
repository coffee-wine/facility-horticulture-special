interface ResultCardProps {
  score: number;
  level: string;
  summary: string;
  data?: Record<string, unknown>;
  className?: string;
}

const LEVEL_META: Record<string, { label: string; bg: string; text: string }> = {
  pass: { label: "正常", bg: "bg-green-100", text: "text-green-800" },
  warning: { label: "警告", bg: "bg-amber-100", text: "text-amber-800" },
  high: { label: "高风险", bg: "bg-red-100", text: "text-red-800" },
  uncertain: { label: "不确定", bg: "bg-gray-100", text: "text-gray-800" },
};

function scoreColor(score: number): string {
  if (score >= 85) return "text-green-600";
  if (score >= 70) return "text-amber-600";
  return "text-red-600";
}

function scoreRing(score: number): string {
  if (score >= 85) return "stroke-green-500";
  if (score >= 70) return "stroke-amber-500";
  return "stroke-red-500";
}

export default function ResultCard({ score, level, summary, data, className = "" }: ResultCardProps) {
  const meta = LEVEL_META[level] ?? LEVEL_META.uncertain;
  const circumference = 2 * Math.PI * 36;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className={`rounded-xl border bg-white p-6 shadow-sm ${className}`}>
      <div className="flex flex-wrap items-start gap-6">
        {/* Score ring */}
        <div className="relative flex shrink-0 items-center justify-center">
          <svg width="88" height="88" className="-rotate-90">
            <circle cx="44" cy="44" r="36" fill="none" stroke="#e5e7eb" strokeWidth="6" />
            <circle
              cx="44" cy="44" r="36" fill="none"
              strokeWidth="6" strokeLinecap="round"
              className={scoreRing(score)}
              strokeDasharray={circumference}
              strokeDashoffset={offset}
            />
          </svg>
          <span className={`absolute text-xl font-bold ${scoreColor(score)}`}>
            {score}
          </span>
        </div>

        {/* Level + summary */}
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex items-center gap-3">
            <span className={`inline-block rounded-full px-3 py-0.5 text-xs font-medium ${meta.bg} ${meta.text}`}>
              {meta.label}
            </span>
            <span className="text-xs text-gray-400">level: {level}</span>
          </div>
          <p className="text-sm leading-relaxed text-gray-700">{summary}</p>
        </div>
      </div>

      {/* Data section */}
      {data && Object.keys(data).length > 0 && (
        <details className="mt-4 border-t pt-3">
          <summary className="cursor-pointer text-xs font-medium text-gray-400 hover:text-gray-600">
            查看详细数据
          </summary>
          <pre className="mt-2 overflow-x-auto rounded-lg bg-gray-50 p-3 text-xs text-gray-600">
            {JSON.stringify(data, null, 2)}
          </pre>
        </details>
      )}
    </div>
  );
}
