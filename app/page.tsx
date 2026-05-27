import FeatureCard from "@/components/FeatureCard";

const features = [
  {
    title: "温室环境参数调控模拟器",
    path: "/environment-simulator",
    description: "选择气候区、设施类型、作物和环境参数，模拟温室环境调控方案并获得教学反馈。",
  },
  {
    title: "周年生产方案智能评审与优化",
    path: "/plan-review",
    description: "提交周年生产方案文本，获取分项评分、问题清单和优化方向建议。",
  },
  {
    title: "前沿技术体验演示",
    path: "/frontier-tech",
    description: "体验 AI 作物长势监测演示，了解智能技术在现代设施园艺中的应用。",
  },
  {
    title: "过程性评价与学习诊断看板",
    path: "/evaluation-dashboard",
    description: "上传学习数据，生成班级学情分析和学生个人学习诊断报告。",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 via-white to-gray-50">
      {/* Hero */}
      <section className="border-b border-green-100 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto max-w-4xl px-4 py-12 text-center sm:py-16">
          <h1 className="mb-3 text-3xl font-bold tracking-tight text-green-900 sm:text-4xl">
            《设施园艺学》课程特色功能智能体
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-gray-500">
            实践训练与学习诊断智能体第一版 &mdash; 涵盖温室调控模拟、周年生产方案评审、
            AI 作物监测演示、过程性评价四大教学功能
          </p>
        </div>
      </section>

      {/* Feature cards */}
      <section className="mx-auto max-w-4xl px-4 py-10">
        <div className="grid gap-5 sm:grid-cols-2">
          {features.map((f, i) => (
            <FeatureCard key={f.path} title={f.title} description={f.description} path={f.path} index={i} />
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="mx-auto max-w-4xl px-4 pb-8 pt-6 text-center">
        <p className="text-xs leading-relaxed text-gray-400">
          本系统为教学辅助工具，不替代教师最终判断、不生成最终课程成绩、不进行真实生产诊断。
        </p>
      </footer>
    </div>
  );
}
