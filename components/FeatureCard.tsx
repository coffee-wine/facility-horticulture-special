import Link from "next/link";

interface FeatureCardProps {
  title: string;
  description: string;
  path: string;
  index: number;
}

const BG_CLASSES = [
  "from-green-50 to-emerald-50 border-green-200 hover:border-green-400",
  "from-blue-50 to-cyan-50 border-blue-200 hover:border-blue-400",
  "from-amber-50 to-orange-50 border-amber-200 hover:border-amber-400",
  "from-violet-50 to-purple-50 border-violet-200 hover:border-violet-400",
];

const ICONS = ["🌱", "📋", "🤖", "📊"];

export default function FeatureCard({ title, description, path, index }: FeatureCardProps) {
  const bg = BG_CLASSES[index % BG_CLASSES.length];
  const icon = ICONS[index % ICONS.length];

  return (
    <Link
      href={path}
      className={`group flex flex-col rounded-xl border bg-gradient-to-br p-6 shadow-sm transition hover:shadow-md ${bg}`}
    >
      <span className="mb-3 text-2xl">{icon}</span>
      <h3 className="mb-2 text-lg font-semibold text-gray-800">{title}</h3>
      <p className="text-sm leading-relaxed text-gray-500">{description}</p>
      <span className="mt-3 text-xs font-medium text-gray-400 group-hover:text-gray-600">
        进入功能 &rarr;
      </span>
    </Link>
  );
}
