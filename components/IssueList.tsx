interface Issue {
  category: string;
  severity: string;
  problem: string;
  evidence: string;
  suggestion: string;
  confidence?: number;
}

interface IssueListProps {
  issues: Issue[];
  className?: string;
}

const SEVERITY_META: Record<string, { label: string; dot: string; bg: string }> = {
  high: { label: "严重", dot: "bg-red-500", bg: "bg-red-50 border-red-200" },
  medium: { label: "中等", dot: "bg-amber-500", bg: "bg-amber-50 border-amber-200" },
  low: { label: "轻微", dot: "bg-blue-500", bg: "bg-blue-50 border-blue-200" },
};

export default function IssueList({ issues, className = "" }: IssueListProps) {
  if (!issues || issues.length === 0) {
    return (
      <div className={`rounded-xl border border-green-200 bg-green-50 p-4 text-center text-sm text-green-700 ${className}`}>
        未发现明显问题
      </div>
    );
  }

  return (
    <div className={`space-y-3 ${className}`}>
      <h4 className="text-sm font-medium text-gray-500">问题列表（{issues.length}）</h4>
      {issues.map((issue, i) => {
        const meta = SEVERITY_META[issue.severity] ?? SEVERITY_META.medium;
        return (
          <div key={i} className={`rounded-lg border p-4 ${meta.bg}`}>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className={`inline-block h-2 w-2 rounded-full ${meta.dot}`} />
              <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${meta.bg.split(" ")[0]} text-gray-700`}>
                {issue.category}
              </span>
              <span className="rounded bg-white/60 px-1.5 py-0.5 text-xs text-gray-500">
                {meta.label}
              </span>
            </div>
            <p className="mb-1 text-sm font-medium text-gray-800">{issue.problem}</p>
            <p className="mb-1 text-xs text-gray-500">
              <span className="font-medium">依据：</span>{issue.evidence}
            </p>
            <p className="text-xs text-gray-500">
              <span className="font-medium">建议：</span>{issue.suggestion}
            </p>
            {issue.confidence !== undefined && (
              <p className="mt-1 text-xs text-gray-400">
                置信度：{Math.round(issue.confidence * 100)}%
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
