"use client";

import { useState } from "react";
import ResultCard from "@/components/ResultCard";
import IssueList from "@/components/IssueList";
import ReviewNotice from "@/components/ReviewNotice";

type StudentDataItem = {
  student_id: string;
  name: string;
  learning_minutes: number;
  chapter_progress: number;
  quiz_score: number;
  assignment_score: number;
  simulation_count: number;
  interaction_count?: number;
  weak_points?: string[];
};

type EvaluationResult = {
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
    class_summary: {
      average_score: number;
      weak_knowledge_points?: string[];
      risk_student_count: number;
      teaching_suggestion?: string;
    };
    student_reports: {
      student_id: string;
      name: string;
      process_score_suggestion: number;
      level: string;
      weak_points?: string[];
      suggestion: string;
      teacher_review_required: boolean;
      review_reason: string;
    }[];
  };
};

const NORMAL_SAMPLE: StudentDataItem[] = [
  {
    student_id: "2024001",
    name: "张三",
    learning_minutes: 450,
    chapter_progress: 0.85,
    quiz_score: 82,
    assignment_score: 88,
    simulation_count: 5,
    interaction_count: 12,
    weak_points: ["温度调控"],
  },
  {
    student_id: "2024002",
    name: "李四",
    learning_minutes: 380,
    chapter_progress: 0.78,
    quiz_score: 75,
    assignment_score: 80,
    simulation_count: 3,
    interaction_count: 8,
    weak_points: ["湿度调控", "CO\u2082施肥"],
  },
  {
    student_id: "2024003",
    name: "王五",
    learning_minutes: 520,
    chapter_progress: 0.92,
    quiz_score: 90,
    assignment_score: 85,
    simulation_count: 6,
    interaction_count: 15,
  },
];

const HIGH_RISK_SAMPLE: StudentDataItem[] = [
  {
    student_id: "2024004",
    name: "赵六",
    learning_minutes: 60,
    chapter_progress: 0.25,
    quiz_score: 45,
    assignment_score: 50,
    simulation_count: 0,
    interaction_count: 2,
    weak_points: ["温度调控", "光照调控", "CO\u2082施肥"],
  },
  {
    student_id: "2024005",
    name: "钱七",
    learning_minutes: 90,
    chapter_progress: 0.35,
    quiz_score: 52,
    assignment_score: 48,
    simulation_count: 1,
    interaction_count: 3,
    weak_points: ["温室结构", "环境调控"],
  },
  {
    student_id: "2024006",
    name: "孙八",
    learning_minutes: 150,
    chapter_progress: 0.5,
    quiz_score: 58,
    assignment_score: 55,
    simulation_count: 0,
    interaction_count: 5,
    weak_points: ["病虫害防治", "营养管理"],
  },
];

const LEVEL_META: Record<string, { label: string; bg: string; text: string }> = {
  pass: { label: "正常", bg: "bg-green-100", text: "text-green-800" },
  warning: { label: "警告", bg: "bg-amber-100", text: "text-amber-800" },
  high: { label: "高风险", bg: "bg-red-100", text: "text-red-800" },
  uncertain: { label: "不确定", bg: "bg-gray-100", text: "text-gray-800" },
};

export default function EvaluationDashboardPage() {
  const [students, setStudents] = useState<StudentDataItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState("");

  function setStudentField(index: number, field: string, raw: string) {
    setStudents((prev) => {
      const updated = prev.map((s) => ({ ...s }));
      const student = updated[index];
      if (field === "student_id" || field === "name") {
        (student as Record<string, unknown>)[field] = raw;
      } else if (field === "chapter_progress") {
        (student as Record<string, unknown>)[field] = Number(raw) / 100;
      } else if (field === "weak_points") {
        (student as Record<string, unknown>)[field] = raw
          ? raw.split(/[,，、]/).map((s) => s.trim()).filter(Boolean)
          : [];
      } else {
        (student as Record<string, unknown>)[field] = raw === "" ? 0 : Number(raw);
      }
      return updated;
    });
  }

  function loadSample(data: StudentDataItem[]) {
    setStudents(data.map((s) => ({ ...s, weak_points: s.weak_points ? [...s.weak_points] : undefined })));
    setResult(null);
    setError("");
    setSelectedStudentId("");
  }

  async function handleSubmit() {
    if (students.length === 0) {
      setError("请先加载或输入学生数据");
      return;
    }
    setError("");
    setLoading(true);
    setResult(null);

    try {
      const res = await fetch("/api/evaluation/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ students }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error?.message || `请求失败（${res.status}）`);
      }
      const data: EvaluationResult = await res.json();
      setResult(data);
      setSelectedStudentId("");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "未知错误");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-gradient-to-r from-blue-700 to-blue-500">
        <div className="mx-auto max-w-5xl px-4 py-8">
          <h1 className="text-2xl font-bold text-white">过程性评价与学习诊断看板</h1>
          <p className="mt-1 text-sm text-blue-100">
            教师可以查看班级整体学习风险；学生可以查看个人学习进度、薄弱点和改进建议。
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 py-8">
        <div className="mb-6 flex flex-wrap gap-3">
          <button
            onClick={() => loadSample(NORMAL_SAMPLE)}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            填充正常学习示例
          </button>
          <button
            onClick={() => loadSample(HIGH_RISK_SAMPLE)}
            className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50"
          >
            填充高风险学习示例
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="rounded-lg bg-cta px-6 py-2 text-sm font-medium text-white transition hover:bg-cta-hover disabled:opacity-50"
          >
            {loading ? "诊断中..." : "开始诊断"}
          </button>
        </div>
        <p className="mb-6 text-xs text-gray-400">
          可直接填写或修改输入内容，也可使用示例数据快速体验系统判断效果。
        </p>

        {students.length > 0 && (
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold text-gray-700">
              学生过程性学习数据（{students.length} 人）
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-sm">
                <thead>
                  <tr className="border-b text-xs text-gray-400">
                    <th className="px-2 py-2 text-left">学号</th>
                    <th className="px-2 py-2 text-left">姓名</th>
                    <th className="px-2 py-2 text-right">学习时长(分钟)</th>
                    <th className="px-2 py-2 text-right">章节完成度(%)</th>
                    <th className="px-2 py-2 text-right">测验成绩</th>
                    <th className="px-2 py-2 text-right">作业成绩</th>
                    <th className="px-2 py-2 text-right">实训次数</th>
                    <th className="px-2 py-2 text-right">互动次数</th>
                    <th className="px-2 py-2 text-left">薄弱知识点</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s, i) => (
                    <tr key={i} className="border-b last:border-0">
                      <td className="px-2 py-1.5">
                        <input
                          type="text"
                          value={s.student_id}
                          onChange={(e) => setStudentField(i, "student_id", e.target.value)}
                          className="w-full rounded border border-gray-200 px-2 py-1 text-xs focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="text"
                          value={s.name}
                          onChange={(e) => setStudentField(i, "name", e.target.value)}
                          className="w-full rounded border border-gray-200 px-2 py-1 text-xs focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="number" min={0}
                          value={s.learning_minutes}
                          onChange={(e) => setStudentField(i, "learning_minutes", e.target.value)}
                          className="w-full rounded border border-gray-200 px-2 py-1 text-right text-xs focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="number" min={0} max={100}
                          value={Math.round(s.chapter_progress * 100)}
                          onChange={(e) => setStudentField(i, "chapter_progress", e.target.value)}
                          className="w-full rounded border border-gray-200 px-2 py-1 text-right text-xs focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="number" min={0} max={100}
                          value={s.quiz_score}
                          onChange={(e) => setStudentField(i, "quiz_score", e.target.value)}
                          className="w-full rounded border border-gray-200 px-2 py-1 text-right text-xs focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="number" min={0} max={100}
                          value={s.assignment_score}
                          onChange={(e) => setStudentField(i, "assignment_score", e.target.value)}
                          className="w-full rounded border border-gray-200 px-2 py-1 text-right text-xs focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="number" min={0}
                          value={s.simulation_count}
                          onChange={(e) => setStudentField(i, "simulation_count", e.target.value)}
                          className="w-full rounded border border-gray-200 px-2 py-1 text-right text-xs focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="number" min={0}
                          value={s.interaction_count ?? 0}
                          onChange={(e) => setStudentField(i, "interaction_count", e.target.value)}
                          className="w-full rounded border border-gray-200 px-2 py-1 text-right text-xs focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="text"
                          value={(s.weak_points ?? []).join("、")}
                          onChange={(e) => setStudentField(i, "weak_points", e.target.value)}
                          placeholder="逗号分隔"
                          className="w-full rounded border border-gray-200 px-2 py-1 text-xs focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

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

            <div className="rounded-xl border bg-white p-5 shadow-sm">
              <h3 className="mb-4 text-sm font-semibold text-gray-700">班级概览</h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-xs text-gray-400">平均分</p>
                  <p className="text-2xl font-bold text-gray-800">
                    {result.data.class_summary.average_score}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">高风险学生数</p>
                  <p className="text-2xl font-bold text-red-600">
                    {result.data.class_summary.risk_student_count}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs text-gray-400">教学建议</p>
                  <p className="mt-1 text-sm text-gray-700">
                    {result.data.class_summary.teaching_suggestion || "-"}
                  </p>
                </div>
              </div>
              {result.data.class_summary.weak_knowledge_points && result.data.class_summary.weak_knowledge_points.length > 0 && (
                <div className="mt-4 border-t pt-4">
                  <p className="mb-2 text-xs font-medium text-gray-400">薄弱知识点</p>
                  <div className="flex flex-wrap gap-2">
                    {result.data.class_summary.weak_knowledge_points.map((point, i) => (
                      <span
                        key={i}
                        className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs text-amber-700"
                      >
                        {point}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-xl border bg-white p-5 shadow-sm">
              <h3 className="mb-4 text-sm font-semibold text-gray-700">学生报告</h3>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-sm">
                  <thead>
                    <tr className="border-b text-xs text-gray-400">
                      <th className="px-3 py-2 text-left">学号</th>
                      <th className="px-3 py-2 text-left">姓名</th>
                      <th className="px-3 py-2 text-right">过程评分</th>
                      <th className="px-3 py-2 text-center">等级</th>
                      <th className="px-3 py-2 text-left">薄弱知识点</th>
                      <th className="px-3 py-2 text-left">建议</th>
                      <th className="px-3 py-2 text-center">需复核</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.data.student_reports.map((report) => {
                      const meta = LEVEL_META[report.level] ?? LEVEL_META.uncertain;
                      return (
                        <tr key={report.student_id} className="border-b last:border-0 hover:bg-gray-50">
                          <td className="px-3 py-2 text-xs text-gray-500">{report.student_id}</td>
                          <td className="px-3 py-2 font-medium text-gray-800">{report.name}</td>
                          <td className="px-3 py-2 text-right font-medium">{report.process_score_suggestion}</td>
                          <td className="px-3 py-2 text-center">
                            <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${meta.bg} ${meta.text}`}>
                              {meta.label}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-xs text-gray-600">
                            {(report.weak_points ?? []).length > 0
                              ? (report.weak_points ?? []).join("、")
                              : "-"}
                          </td>
                          <td className="max-w-xs px-3 py-2 text-xs text-gray-600">{report.suggestion}</td>
                          <td className="px-3 py-2 text-center">
                            {report.teacher_review_required ? (
                              <span className="text-xs font-medium text-red-600">是</span>
                            ) : (
                              <span className="text-xs text-gray-400">否</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Student personal diagnosis */}
            <div className="rounded-xl border bg-white p-5 shadow-sm">
              <h3 className="mb-4 text-sm font-semibold text-gray-700">学生个人学习诊断</h3>
              <p className="mb-4 text-xs text-gray-400">
                选择一名学生，查看个人学习数据与诊断结果。
              </p>

              <div className="mb-4">
                <label className="mb-1 block text-xs font-medium text-gray-600">选择学生</label>
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="w-full max-w-xs rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="">请选择</option>
                  {students.map((s) => (
                    <option key={s.student_id} value={s.student_id}>
                      {s.name}（{s.student_id}）
                    </option>
                  ))}
                </select>
              </div>

              {selectedStudentId && (() => {
                const raw = students.find((s) => s.student_id === selectedStudentId);
                const report = result.data.student_reports.find((r) => r.student_id === selectedStudentId);
                if (!raw || !report) return null;

                const meta = LEVEL_META[report.level] ?? LEVEL_META.uncertain;
                const needAttention = report.level === "high" || report.teacher_review_required;

                return (
                  <div className="space-y-4">
                    {needAttention && (
                      <div className="rounded-xl border-2 border-red-300 bg-red-50 p-4">
                        <div className="flex items-start gap-3">
                          <span className="mt-0.5 text-xl">⚠️</span>
                          <div>
                            <h4 className="font-semibold text-red-800">建议教师复核 / 联系教师指导</h4>
                            {report.review_reason && (
                              <p className="mt-1 text-sm leading-relaxed text-red-700">{report.review_reason}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <p className="text-xs text-gray-400">学号</p>
                        <p className="mt-0.5 text-sm font-medium text-gray-800">{raw.student_id}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">姓名</p>
                        <p className="mt-0.5 text-sm font-medium text-gray-800">{raw.name}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">学习时长（分钟）</p>
                        <p className="mt-0.5 text-sm font-medium text-gray-800">{raw.learning_minutes}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">章节完成度</p>
                        <p className="mt-0.5 text-sm font-medium text-gray-800">{Math.round(raw.chapter_progress * 100)}%</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">测验成绩</p>
                        <p className="mt-0.5 text-sm font-medium text-gray-800">{raw.quiz_score}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">作业成绩</p>
                        <p className="mt-0.5 text-sm font-medium text-gray-800">{raw.assignment_score}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">实训次数</p>
                        <p className="mt-0.5 text-sm font-medium text-gray-800">{raw.simulation_count}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">互动次数</p>
                        <p className="mt-0.5 text-sm font-medium text-gray-800">{raw.interaction_count ?? 0}</p>
                      </div>
                    </div>

                    <div className="border-t pt-4">
                      <h4 className="mb-3 text-xs font-semibold text-gray-500">诊断结果</h4>
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <div>
                          <p className="text-xs text-gray-400">过程评分</p>
                          <p className="mt-0.5 text-sm font-medium text-gray-800">{report.process_score_suggestion}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-400">等级</p>
                          <p className="mt-0.5">
                            <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${meta.bg} ${meta.text}`}>
                              {meta.label}
                            </span>
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-400">需复核</p>
                          <p className="mt-0.5 text-sm font-medium text-gray-800">
                            {report.teacher_review_required ? "是" : "否"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-400">复核原因</p>
                          <p className="mt-0.5 text-sm text-gray-700">{report.review_reason || "-"}</p>
                        </div>
                      </div>
                    </div>

                    {(report.weak_points ?? []).length > 0 && (
                      <div className="border-t pt-4">
                        <p className="mb-2 text-xs font-medium text-gray-400">薄弱知识点</p>
                        <div className="flex flex-wrap gap-2">
                          {(report.weak_points ?? []).map((wp, i) => (
                            <span
                              key={i}
                              className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs text-amber-700"
                            >
                              {wp}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="rounded-lg border border-blue-100 bg-blue-50 p-4">
                      <p className="text-xs font-medium text-blue-700">改进建议</p>
                      <p className="mt-1 text-sm text-blue-800">{report.suggestion}</p>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        <div className="mt-10 rounded-xl border border-amber-200 bg-amber-50/50 p-4 text-center">
          <p className="text-xs leading-relaxed text-amber-700">
            系统只提供过程性评价建议，不生成最终课程成绩，不能替代教师最终评价。
            教师应结合课程标准和学生实际情况进行最终判断，学生应以教师评价为准。
          </p>
        </div>
      </div>
    </div>
  );
}
