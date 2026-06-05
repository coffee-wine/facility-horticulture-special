"use client";

import { useState } from "react";
import ResultCard from "@/components/ResultCard";
import IssueList from "@/components/IssueList";
import ReviewNotice from "@/components/ReviewNotice";

type FormData = {
  climate_zone: string;
  season: string;
  greenhouse_type: string;
  crop: string;
  growth_stage: string;
  ventilation: number;
  shading: number;
  irrigation: string;
  heating_temperature: string;
  lighting_hours: string;
  co2: string;
};

type SimulateResult = {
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
  data: Record<string, unknown>;
};

const NORMAL_SAMPLE: FormData = {
  climate_zone: "北方寒冷地区",
  season: "春季",
  greenhouse_type: "日光温室",
  crop: "番茄",
  growth_stage: "营养生长期",
  ventilation: 40,
  shading: 0,
  irrigation: "中",
  heating_temperature: "18",
  lighting_hours: "4",
  co2: "800",
};

const HIGH_RISK_SAMPLE: FormData = {
  climate_zone: "南方湿热地区",
  season: "夏季",
  greenhouse_type: "连栋温室",
  crop: "黄瓜",
  growth_stage: "结果期",
  ventilation: 10,
  shading: 0,
  irrigation: "高",
  heating_temperature: "",
  lighting_hours: "",
  co2: "",
};

type FieldName = keyof FormData;

const LABELS: Record<FieldName, string> = {
  climate_zone: "气候区",
  season: "季节",
  greenhouse_type: "设施类型",
  crop: "作物",
  growth_stage: "生育阶段",
  ventilation: "通风开度（%）",
  shading: "遮阳比例（%）",
  irrigation: "灌溉水平",
  heating_temperature: "加温目标温度（℃）",
  lighting_hours: "补光时长（h）",
  co2: "CO₂ 浓度（ppm）",
};

export default function EnvironmentSimulatorPage() {
  const [form, setForm] = useState<FormData>({
    climate_zone: "",
    season: "",
    greenhouse_type: "",
    crop: "",
    growth_stage: "",
    ventilation: 50,
    shading: 0,
    irrigation: "中",
    heating_temperature: "",
    lighting_hours: "",
    co2: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<SimulateResult | null>(null);

  function setField(field: FieldName, value: string | number) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function loadSample(data: FormData) {
    setForm(data);
    setResult(null);
    setError("");
  }

  async function handleSubmit() {
    const required: FieldName[] = ["climate_zone", "season", "greenhouse_type", "crop", "growth_stage", "ventilation", "shading", "irrigation"];
    const missing = required.filter((k) => !form[k] && form[k] !== 0);
    if (missing.length > 0) {
      setError(`请填写完整：${missing.map((k) => LABELS[k]).join("、")}`);
      return;
    }
    setError("");
    setLoading(true);
    setResult(null);

    const body: Record<string, unknown> = {
      climate_zone: form.climate_zone,
      season: form.season,
      greenhouse_type: form.greenhouse_type,
      crop: form.crop,
      growth_stage: form.growth_stage,
      ventilation: Number(form.ventilation),
      shading: Number(form.shading),
      irrigation: form.irrigation,
    };
    if (form.heating_temperature !== "") body.heating_temperature = Number(form.heating_temperature);
    if (form.lighting_hours !== "") body.lighting_hours = Number(form.lighting_hours);
    if (form.co2 !== "") body.co2 = Number(form.co2);

    try {
      const res = await fetch("/api/simulate-environment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error?.message || `请求失败（${res.status}）`);
      }
      const data: SimulateResult = await res.json();
      setResult(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "未知错误");
    } finally {
      setLoading(false);
    }
  }

  const selectOptions: Partial<Record<FieldName, string[]>> = {
    climate_zone: ["北方寒冷地区", "南方湿热地区", "西北干旱地区", "青藏高寒地区"],
    season: ["春季", "夏季", "秋季", "冬季"],
    greenhouse_type: ["日光温室", "连栋温室", "塑料大棚", "简易棚"],
    crop: ["番茄", "黄瓜", "生菜", "辣椒", "草莓"],
    growth_stage: ["苗期", "营养生长期", "开花坐果期", "结果期"],
    irrigation: ["少", "中", "高"],
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-700 to-blue-500">
        <div className="mx-auto max-w-5xl px-4 py-8">
          <h1 className="text-2xl font-bold text-white">温室环境参数调控模拟器</h1>
          <p className="mt-1 text-sm text-blue-100">
            选择气候区、设施类型、作物和环境参数，模拟温室环境调控方案并获得教学反馈。
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 py-8">
        {/* Toolbar */}
        <div className="mb-6 flex flex-wrap gap-3">
          <button
            onClick={() => loadSample(NORMAL_SAMPLE)}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            填充正常示例
          </button>
          <button
            onClick={() => loadSample(HIGH_RISK_SAMPLE)}
            className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50"
          >
            填充高风险示例
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="rounded-lg bg-cta px-6 py-2 text-sm font-medium text-white transition hover:bg-cta-hover disabled:opacity-50"
          >
            {loading ? "模拟中..." : "开始模拟"}
          </button>
        </div>
        <p className="mb-6 text-xs text-gray-400">
          可直接填写或修改输入内容，也可使用示例数据快速体验系统判断效果。
        </p>

        {/* Form */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Basic info */}
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold text-gray-700">基本信息</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {(Object.keys(selectOptions) as FieldName[]).slice(0, 5).map((field) => (
                <div key={field}>
                  <label className="mb-1 block text-xs font-medium text-gray-600">{LABELS[field]}</label>
                  <select
                    value={form[field] as string}
                    onChange={(e) => setField(field, e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="">请选择</option>
                    {(selectOptions[field] ?? []).map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>

          {/* Environmental params */}
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold text-gray-700">环境参数</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {/* Ventilation slider */}
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-gray-600">
                  通风开度（%）：<span className="font-bold text-green-700">{form.ventilation}</span>
                </label>
                <input
                  type="range"
                  min={0} max={100} step={1}
                  value={form.ventilation}
                  onChange={(e) => setField("ventilation", Number(e.target.value))}
                  className="w-full accent-green-500"
                />
                <div className="flex justify-between text-[10px] text-gray-400">
                  <span>0</span><span>100</span>
                </div>
              </div>

              {/* Shading slider */}
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-gray-600">
                  遮阳比例（%）：<span className="font-bold text-green-700">{form.shading}</span>
                </label>
                <input
                  type="range"
                  min={0} max={100} step={5}
                  value={form.shading}
                  onChange={(e) => setField("shading", Number(e.target.value))}
                  className="w-full accent-green-500"
                />
                <div className="flex justify-between text-[10px] text-gray-400">
                  <span>0</span><span>100</span>
                </div>
              </div>

              {/* Irrigation select */}
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">灌溉水平</label>
                <select
                  value={form.irrigation}
                  onChange={(e) => setField("irrigation", e.target.value)}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                >
                  {(selectOptions.irrigation ?? []).map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              {/* Optional: heating */}
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">加温目标温度（℃）</label>
                <input
                  type="number" min={0} max={30} step={0.5}
                  value={form.heating_temperature}
                  onChange={(e) => setField("heating_temperature", e.target.value)}
                  placeholder="可选"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {/* Optional: lighting */}
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">补光时长（h）</label>
                <input
                  type="number" min={0} max={16} step={0.5}
                  value={form.lighting_hours}
                  onChange={(e) => setField("lighting_hours", e.target.value)}
                  placeholder="可选"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {/* Optional: co2 */}
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">CO₂ 浓度（ppm）</label>
                <input
                  type="number" min={300} max={2000} step={50}
                  value={form.co2}
                  onChange={(e) => setField("co2", e.target.value)}
                  placeholder="可选"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>
            </div>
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
          </div>
        )}
      </div>
    </div>
  );
}
