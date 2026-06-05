"use client";

import { useState } from "react";
import ResultCard from "@/components/ResultCard";
import IssueList from "@/components/IssueList";
import ReviewNotice from "@/components/ReviewNotice";

type FormData = {
  crop: string;
  image_source: string;
  sample_image: string;
  scene_description: string;
  growth_stage: string;
  facility_type: string;
  monitoring_goal: string;
};

type CropMonitorResult = {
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
    growth_status?: string;
    possible_problems?: string[];
    management_suggestions?: string[];
    image_quality?: string;
    learning_points?: string[];
    [key: string]: unknown;
  };
};

type FieldName = keyof FormData;

const LABELS: Record<FieldName, string> = {
  crop: "作物",
  image_source: "图片来源",
  sample_image: "样例图片",
  scene_description: "场景描述",
  growth_stage: "生育阶段",
  facility_type: "设施类型",
  monitoring_goal: "监测目标",
};

const SAMPLE_IMAGES = [
  { value: "sample_normal.jpg", label: "正常叶片" },
  { value: "sample_leaf_yellow.jpg", label: "叶片发黄" },
  { value: "sample_weak_growth.jpg", label: "长势偏弱" },
  { value: "sample_blurred.jpg", label: "图片模糊" },
  { value: "sample_severe.jpg", label: "严重异常" },
  { value: "sample_unrelated.jpg", label: "无关图片" },
];

const NORMAL_SAMPLE: FormData = {
  crop: "番茄",
  image_source: "sample",
  sample_image: "sample_normal.jpg",
  scene_description: "叶片颜色正常，植株长势较好",
  growth_stage: "营养生长期",
  facility_type: "连栋温室",
  monitoring_goal: "判断长势、发现异常",
};

const SEVERE_SAMPLE: FormData = {
  crop: "黄瓜",
  image_source: "sample",
  sample_image: "sample_severe.jpg",
  scene_description: "出现大面积萎蔫、坏死、疑似严重病害",
  growth_stage: "结果期",
  facility_type: "连栋温室",
  monitoring_goal: "判断长势、发现异常",
};

export default function FrontierTechPage() {
  const [form, setForm] = useState<FormData>({
    crop: "",
    image_source: "sample",
    sample_image: "",
    scene_description: "",
    growth_stage: "",
    facility_type: "",
    monitoring_goal: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<CropMonitorResult | null>(null);

  function setField(field: FieldName, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function loadSample(data: FormData) {
    setForm(data);
    setResult(null);
    setError("");
  }

  async function handleSubmit() {
    const required: FieldName[] = ["crop", "image_source"];
    const missing = required.filter((k) => !form[k].trim());
    if (form.image_source === "sample" && !form.sample_image.trim()) {
      missing.push("sample_image");
    }
    if (missing.length > 0) {
      setError(`请填写完整：${missing.map((k) => LABELS[k]).join("、")}`);
      return;
    }
    setError("");
    setLoading(true);
    setResult(null);

    const body: Record<string, unknown> = {
      crop: form.crop,
      image_source: form.image_source,
      sample_image: form.sample_image,
    };
    if (form.scene_description.trim()) body.scene_description = form.scene_description;
    if (form.growth_stage.trim()) body.growth_stage = form.growth_stage;
    if (form.facility_type.trim()) body.facility_type = form.facility_type;
    if (form.monitoring_goal.trim()) body.monitoring_goal = form.monitoring_goal;

    try {
      const res = await fetch("/api/frontier-tech/crop-monitor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error?.message || `请求失败（${res.status}）`);
      }
      const data: CropMonitorResult = await res.json();
      setResult(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "未知错误");
    } finally {
      setLoading(false);
    }
  }

  const selectFields: { field: FieldName; options: { value: string; label: string }[] }[] = [
    {
      field: "crop",
      options: [
        { value: "番茄", label: "番茄" },
        { value: "黄瓜", label: "黄瓜" },
        { value: "生菜", label: "生菜" },
        { value: "辣椒", label: "辣椒" },
        { value: "草莓", label: "草莓" },
      ],
    },
    {
      field: "image_source",
      options: [
        { value: "sample", label: "选择样例图片" },
        { value: "upload", label: "样例图片演示（第一版推荐）" },
      ],
    },
    {
      field: "growth_stage",
      options: [
        { value: "苗期", label: "苗期" },
        { value: "营养生长期", label: "营养生长期" },
        { value: "开花坐果期", label: "开花坐果期" },
        { value: "结果期", label: "结果期" },
      ],
    },
    {
      field: "facility_type",
      options: [
        { value: "日光温室", label: "日光温室" },
        { value: "连栋温室", label: "连栋温室" },
        { value: "塑料大棚", label: "塑料大棚" },
        { value: "简易棚", label: "简易棚" },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-700 to-blue-500">
        <div className="mx-auto max-w-5xl px-4 py-8">
          <h1 className="text-2xl font-bold text-white">前沿技术体验演示</h1>
          <p className="mt-1 text-sm text-blue-100">
            第一版以 AI 作物长势监测作为代表性前沿技术进行演示，了解智能技术在现代设施园艺中的应用。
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
            onClick={() => loadSample(SEVERE_SAMPLE)}
            className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50"
          >
            填充严重异常示例
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="rounded-lg bg-cta px-6 py-2 text-sm font-medium text-white transition hover:bg-cta-hover disabled:opacity-50"
          >
            {loading ? "分析中..." : "开始分析"}
          </button>
        </div>
        <p className="mb-6 text-xs text-gray-400">
          可直接填写或修改输入内容，也可使用示例数据快速体验系统判断效果。
        </p>

        {/* Form */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Basic info */}
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold text-gray-700">作物与图片来源</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {selectFields.slice(0, 2).map(({ field, options }) => (
                <div key={field}>
                  <label className="mb-1 block text-xs font-medium text-gray-600">{LABELS[field]}</label>
                  <select
                    value={form[field] as string}
                    onChange={(e) => setField(field, e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="">请选择</option>
                    {options.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            {/* Sample image selector */}
            {form.image_source === "sample" && (
              <div className="mt-4">
                <label className="mb-1 block text-xs font-medium text-gray-600">选择样例图片</label>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {SAMPLE_IMAGES.map((img) => (
                    <button
                      key={img.value}
                      type="button"
                      onClick={() => setField("sample_image", img.value)}
                      className={`rounded-lg border px-2 py-2 text-xs transition ${form.sample_image === img.value
                          ? "border-green-500 bg-green-50 font-medium text-green-700"
                          : "border-gray-200 bg-white text-gray-500 hover:border-blue-300"
                        }`}
                    >
                      {img.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Upload placeholder */}
            {form.image_source === "upload" && (
              <div className="mt-4 rounded-lg border border-dashed border-gray-300 bg-gray-50 p-6 text-center">
                <p className="text-sm text-gray-400">第一版建议使用样例图片进行稳定演示</p>
                <p className="mt-1 text-xs text-gray-300">图片上传功能将在后续版本中完善</p>
              </div>
            )}
          </div>

          {/* Description & meta */}
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold text-gray-700">场景与设置</h2>
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">场景描述</label>
                <textarea
                  value={form.scene_description}
                  onChange={(e) => setField("scene_description", e.target.value)}
                  placeholder="描述作物当前的长势、叶片状态或疑似问题..."
                  rows={4}
                  className="w-full resize-y rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {selectFields.slice(2).map(({ field, options }) => (
                  <div key={field}>
                    <label className="mb-1 block text-xs font-medium text-gray-600">{LABELS[field]}</label>
                    <select
                      value={form[field] as string}
                      onChange={(e) => setField(field, e.target.value)}
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    >
                      <option value="">请选择</option>
                      {options.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                ))}

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-gray-600">监测目标</label>
                  <input
                    type="text"
                    value={form.monitoring_goal}
                    onChange={(e) => setField("monitoring_goal", e.target.value)}
                    placeholder="如：判断长势、发现异常、了解 AI 监测"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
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

            {/* Extra data */}
            {result.data.growth_status && (
              <div className="rounded-xl border bg-white p-5 shadow-sm">
                <h3 className="mb-3 text-sm font-semibold text-gray-700">长势分析</h3>
                <div className="mb-2">
                  <span className="text-xs text-gray-400">长势状态：</span>
                  <span className="text-sm font-medium text-gray-800">{result.data.growth_status}</span>
                </div>
                <div>
                  <span className="text-xs text-gray-400">图片质量：</span>
                  <span className="text-sm text-gray-700">
                    {result.data.image_quality || "样例图片，未进行真实图像质量评估"}
                  </span>
                </div>
              </div>
            )}

            {result.data.possible_problems && result.data.possible_problems.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 shadow-sm">
                <h3 className="mb-3 text-sm font-semibold text-amber-700">疑似问题</h3>
                <ul className="list-inside list-disc space-y-1 text-sm text-amber-800">
                  {result.data.possible_problems.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {result.data.management_suggestions && result.data.management_suggestions.length > 0 && (
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-5 shadow-sm">
                <h3 className="mb-3 text-sm font-semibold text-blue-700">管理建议</h3>
                <ul className="list-inside list-disc space-y-1 text-sm text-blue-800">
                  {result.data.management_suggestions.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {result.data.learning_points && result.data.learning_points.length > 0 && (
              <div className="rounded-xl border border-purple-200 bg-purple-50 p-5 shadow-sm">
                <h3 className="mb-3 text-sm font-semibold text-purple-700">关联知识点</h3>
                <div className="flex flex-wrap gap-2">
                  {result.data.learning_points.map((item, i) => (
                    <span
                      key={i}
                      className="rounded-full border border-purple-200 bg-white px-3 py-1 text-xs text-purple-700"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Disclaimer */}
        <div className="mt-10 rounded-xl border border-amber-200 bg-amber-50/50 p-4 text-center">
          <p className="text-xs leading-relaxed text-amber-700">
            本功能只用于教学演示，不进行真实病虫害确诊，不作为真实生产诊断依据。
            分析结果不能替代教师或农业技术人员判断，不能用于真实生产决策。
          </p>
        </div>
      </div>
    </div>
  );
}
