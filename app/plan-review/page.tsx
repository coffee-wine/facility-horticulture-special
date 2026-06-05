"use client";

import { useState } from "react";
import ResultCard from "@/components/ResultCard";
import IssueList from "@/components/IssueList";
import ReviewNotice from "@/components/ReviewNotice";

type FormData = {
  climate_zone: string;
  greenhouse_type: string;
  main_crop: string;
  goal: string;
  plan_text: string;
  expected_output: string;
  constraints: string;
};

type PlanReviewResult = {
  score: number;
  level: string;
  summary: string;
  issues: {
    category: string;
    severity: string;
    problem: string;
    evidence: string;
    suggestion: string;
    confidence?: number;
  }[];
  teacher_review_required: boolean;
  review_reason: string;
  data: {
    dimension_scores?: Record<string, number>;
    highlights?: string[];
    missing_parts?: string[];
    optimization_direction?: string[];
    [key: string]: unknown;
  };
};

type FieldName = keyof FormData;

const LABELS: Record<FieldName, string> = {
  climate_zone: "气候区",
  greenhouse_type: "设施类型",
  main_crop: "主要作物",
  goal: "设计目标",
  plan_text: "方案正文",
  expected_output: "预期产出",
  constraints: "限制条件",
};

const COMPLETE_SAMPLE: FormData = {
  climate_zone: "北方寒冷地区",
  greenhouse_type: "日光温室",
  main_crop: "番茄",
  goal: "周年供应、优质生产",
  plan_text:
    "本方案针对北方寒冷地区，采用节能型日光温室进行番茄周年生产。\n" +
    "一、设施选型：选用下沉式日光温室，后墙采用土墙或复合保温墙体，配备自动卷帘机和保温被，冬季夜间保温效果良好。\n" +
    "二、茬口安排：\n" +
    "  - 春季茬（2—6月）：选择耐低温弱光品种，1月育苗，2月定植，4—6月采收；\n" +
    "  - 秋冬茬（8—12月）：选择抗病品种，7月育苗，8月定植，10—12月采收。\n" +
    "三、环境调控：\n" +
    "  - 温度：白天22—28℃，夜间12—16℃，冬季加强保温被覆盖，必要时辅助加温；\n" +
    "  - 光照：冬季张挂反光幕，每天补光4—6小时；\n" +
    "  - 湿度：相对湿度控制在60—70%，采用膜下滴灌降湿；\n" +
    "  - CO₂：晴天上午增施CO₂气肥至800—1000ppm。\n" +
    "四、水肥管理：采用膜下滴灌水肥一体化，根据生育期调整配方。\n" +
    "五、病虫害防控：坚持预防为主，采用黄蓝板诱杀、定期喷施生物农药。\n" +
    "六、清洁生产：地膜覆盖减少蒸发，滴灌节水节肥，废弃秧蔓集中处理。",
  expected_output: "年产量稳定、品质优良",
  constraints: "冬季低温、光照不足、成本有限",
};

const SHORT_SAMPLE: FormData = {
  climate_zone: "南方湿热地区",
  greenhouse_type: "连栋温室",
  main_crop: "黄瓜",
  goal: "周年供应、优质生产",
  plan_text: "我要用温室种黄瓜。",
  expected_output: "提高黄瓜供应稳定性",
  constraints: "方案正文过短，信息不足",
};

export default function PlanReviewPage() {
  const [form, setForm] = useState<FormData>({
    climate_zone: "",
    greenhouse_type: "",
    main_crop: "",
    goal: "",
    plan_text: "",
    expected_output: "",
    constraints: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<PlanReviewResult | null>(null);

  function setField(field: FieldName, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function loadSample(data: FormData) {
    setForm(data);
    setResult(null);
    setError("");
  }

  async function handleSubmit() {
    const required: FieldName[] = ["climate_zone", "greenhouse_type", "main_crop", "goal", "plan_text"];
    const missing = required.filter((k) => !form[k].trim());
    if (missing.length > 0) {
      setError(`请填写完整：${missing.map((k) => LABELS[k]).join("、")}`);
      return;
    }
    setError("");
    setLoading(true);
    setResult(null);

    const body: Record<string, unknown> = {
      climate_zone: form.climate_zone,
      greenhouse_type: form.greenhouse_type,
      main_crop: form.main_crop,
      goal: form.goal,
      plan_text: form.plan_text,
    };
    if (form.expected_output.trim()) body.expected_output = form.expected_output;
    if (form.constraints.trim()) body.constraints = form.constraints;

    try {
      const res = await fetch("/api/review-production-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error?.message || `请求失败（${res.status}）`);
      }
      const data: PlanReviewResult = await res.json();
      setResult(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "未知错误");
    } finally {
      setLoading(false);
    }
  }

  const selectFields: { field: FieldName; options: string[] }[] = [
    { field: "climate_zone", options: ["北方寒冷地区", "南方湿热地区", "西北干旱地区", "青藏高寒地区"] },
    { field: "greenhouse_type", options: ["日光温室", "连栋温室", "塑料大棚", "简易棚"] },
    { field: "main_crop", options: ["番茄", "黄瓜", "生菜", "辣椒", "草莓"] },
    { field: "goal", options: ["周年供应、优质生产", "周年供应、节能生产", "错季生产、高效益", "观光采摘、科普教育"] },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-700 to-blue-500">
        <div className="mx-auto max-w-5xl px-4 py-8">
          <h1 className="text-2xl font-bold text-white">不同气候区设施园艺周年生产方案智能评审与优化</h1>
          <p className="mt-1 text-sm text-blue-100">
            提交周年生产方案文本，获取分项评分、问题清单和优化方向建议。
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 py-8">
        {/* Toolbar */}
        <div className="mb-6 flex flex-wrap gap-3">
          <button
            onClick={() => loadSample(COMPLETE_SAMPLE)}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            填充完整方案示例
          </button>
          <button
            onClick={() => loadSample(SHORT_SAMPLE)}
            className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50"
          >
            填充内容过少示例
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="rounded-lg bg-cta px-6 py-2 text-sm font-medium text-white transition hover:bg-cta-hover disabled:opacity-50"
          >
            {loading ? "评审中..." : "提交评审"}
          </button>
        </div>
        <p className="mb-6 text-xs text-gray-400">
          可直接填写或修改输入内容，也可使用示例数据快速体验系统判断效果。
        </p>

        {/* Form */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Meta info */}
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold text-gray-700">方案信息</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {selectFields.map(({ field, options }) => (
                <div key={field}>
                  <label className="mb-1 block text-xs font-medium text-gray-600">{LABELS[field]}</label>
                  <select
                    value={form[field] as string}
                    onChange={(e) => setField(field, e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="">请选择</option>
                    {options.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">预期产出</label>
                <input
                  type="text"
                  value={form.expected_output}
                  onChange={(e) => setField("expected_output", e.target.value)}
                  placeholder="可选"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">限制条件</label>
                <input
                  type="text"
                  value={form.constraints}
                  onChange={(e) => setField("constraints", e.target.value)}
                  placeholder="可选"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Plan text */}
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold text-gray-700">方案正文</h2>
            <textarea
              value={form.plan_text}
              onChange={(e) => setField("plan_text", e.target.value)}
              placeholder="请输入周年生产方案，建议包含设施选型、茬口安排、环境调控、水肥管理和病虫害防控等内容..."
              rows={14}
              className="w-full resize-y rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
            />
            <p className="mt-1 text-right text-[10px] text-gray-400">
              {form.plan_text.length} 字
            </p>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="mt-8 space-y-6">
            <ReviewNotice
              teacherReviewRequired={result.teacher_review_required}
              reviewReason={result.review_reason}
            />
            <ResultCard
              score={result.score}
              level={result.level}
              summary={result.summary}
              data={result.data}
            />
            <IssueList issues={result.issues} />

            {/* Extra data */}
            {result.data.dimension_scores && (
              <div className="rounded-xl border bg-white p-5 shadow-sm">
                <h3 className="mb-4 text-sm font-semibold text-gray-700">分项评分</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {Object.entries(result.data.dimension_scores).map(([name, score]) => {
                    const pct = Math.min((score / 20) * 100, 100);
                    const barColor =
                      pct >= 75 ? "bg-green-500" : pct >= 50 ? "bg-amber-500" : "bg-red-400";
                    return (
                      <div key={name}>
                        <div className="mb-1 flex justify-between text-xs">
                          <span className="text-gray-600">{name}</span>
                          <span className="font-medium text-gray-800">{score}</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-gray-100">
                          <div
                            className={`h-2 rounded-full ${barColor} transition-all`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {result.data.highlights && result.data.highlights.length > 0 && (
              <div className="rounded-xl border border-green-200 bg-green-50 p-5 shadow-sm">
                <h3 className="mb-3 text-sm font-semibold text-green-700">方案亮点</h3>
                <ul className="list-inside list-disc space-y-1 text-sm text-green-800">
                  {result.data.highlights.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {result.data.missing_parts && result.data.missing_parts.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 shadow-sm">
                <h3 className="mb-3 text-sm font-semibold text-amber-700">缺失内容</h3>
                <ul className="list-inside list-disc space-y-1 text-sm text-amber-800">
                  {result.data.missing_parts.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {result.data.optimization_direction && result.data.optimization_direction.length > 0 && (
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-5 shadow-sm">
                <h3 className="mb-3 text-sm font-semibold text-blue-700">优化方向</h3>
                <ul className="list-inside list-disc space-y-1 text-sm text-blue-800">
                  {result.data.optimization_direction.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
