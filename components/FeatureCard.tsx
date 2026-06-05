import Link from "next/link";

interface FeatureCardProps {
  title: string;
  description: string;
  path: string;
  index: number;
}

const THEME_CLASSES = [
  "border-l-4 border-l-blue-500 hover:shadow-lg hover:border-blue-400",
  "border-l-4 border-l-green-500 hover:shadow-lg hover:border-green-400",
  "border-l-4 border-l-cyan-500 hover:shadow-lg hover:border-cyan-400",
  "border-l-4 border-l-violet-500 hover:shadow-lg hover:border-violet-400",
];

const ACCENT_BG = [
  "bg-blue-50/40",
  "bg-green-50/40",
  "bg-cyan-50/40",
  "bg-violet-50/40",
];

const ICONS = ["🌱", "📋", "🤖", "📊"];

export default function FeatureCard({ title, description, path, index }: FeatureCardProps) {
  const borderClass = THEME_CLASSES[index % THEME_CLASSES.length];
  const accentBg = ACCENT_BG[index % ACCENT_BG.length];
  const icon = ICONS[index % ICONS.length];

  return (
    <Link
      href={path}
      className={`group flex flex-col rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition hover:shadow-md ${borderClass} ${accentBg}`}
    >
      <span className="mb-3 text-2xl">{icon}</span>
      <h3 className="mb-2 text-lg font-semibold text-gray-900">{title}</h3>
      <p className="text-sm leading-relaxed text-gray-500">{description}</p>
      <span className="mt-3 text-xs font-medium text-blue-600 group-hover:text-blue-700">
        进入功能 &rarr;
      </span>
    </Link>
  );
}
