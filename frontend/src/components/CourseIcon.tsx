import {
  Atom,
  BarChart3,
  Binary,
  BookOpen,
  Boxes,
  Brain,
  Braces,
  Cloud,
  Code2,
  Database,
  GitBranch,
  Server,
  ShieldCheck,
  Smartphone,
  Terminal,
  type LucideIcon,
} from "lucide-react";

// Keyword match on the title wins; otherwise fall back to the category.
const TITLE_RULES: [RegExp, LucideIcon][] = [
  [/git|github/i, GitBranch],
  [/docker|kubernetes|terraform|container/i, Boxes],
  [/react|next\.?js/i, Atom],
  [/typescript|javascript/i, Braces],
  [/sql|postgres|redis|database/i, Database],
  [/aws|cloud|serverless|lambda/i, Cloud],
  [/security|auth/i, ShieldCheck],
  [/algorithm|data structures/i, Binary],
  [/machine learning|deep learning|nlp|llm|pytorch|neural/i, Brain],
  [/data analysis|visualization|statistics|pandas/i, BarChart3],
  [/api|django|fastapi|node|express|backend/i, Server],
  [/mobile|react native|flutter|android|ios/i, Smartphone],
  [/clean code|programming|python/i, Terminal],
];

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  "Web Development": Code2,
  Backend: Server,
  Databases: Database,
  "Data Science": BarChart3,
  "Machine Learning": Brain,
  DevOps: Boxes,
  Cloud: Cloud,
  Mobile: Smartphone,
  Programming: Terminal,
  Security: ShieldCheck,
};

export function iconFor(
  title: string,
  category?: string | null,
): LucideIcon {
  for (const [re, icon] of TITLE_RULES) if (re.test(title)) return icon;
  if (category && CATEGORY_ICONS[category]) return CATEGORY_ICONS[category];
  return BookOpen;
}

/**
 * Contextual course graphic: the matched line icon on a solid tinted
 * tile (no gradients). `thumbnail`, when a real uploaded image exists,
 * takes precedence.
 */
export function CourseIcon({
  title,
  category,
  thumbnail,
  className = "",
  iconSize = 40,
}: {
  title: string;
  category?: string | null;
  thumbnail?: string | null;
  className?: string;
  iconSize?: number;
}) {
  if (thumbnail) {
    return (
      <img
        src={thumbnail}
        alt={title}
        className={`object-cover ${className}`}
      />
    );
  }
  const Icon = iconFor(title, category);
  return (
    <div
      className={`flex items-center justify-center bg-brand-soft text-brand ${className}`}
      aria-hidden
    >
      <Icon size={iconSize} strokeWidth={1.75} />
    </div>
  );
}
