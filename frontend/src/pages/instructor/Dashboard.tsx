import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  CheckCircle2,
  GraduationCap,
  LayoutGrid,
  Plus,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import type { CourseSummary } from "../../api/types";
import {
  Badge,
  Button,
  Card,
  Skeleton,
  Stagger,
  StaggerItem,
} from "../../components/ui";
import { CourseIcon } from "../../components/CourseIcon";

const LEVEL_LABEL: Record<string, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

function MetricCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Users;
  label: string;
  value: number | string;
}) {
  return (
    <Card className="flex items-center gap-4 p-5">
      <span className="flex h-12 w-12 flex-none items-center justify-center rounded-2xl bg-brand-soft text-brand-soft-fg">
        <Icon size={22} />
      </span>
      <div>
        <p className="text-2xl font-bold text-fg">{value}</p>
        <p className="text-xs text-muted">{label}</p>
      </div>
    </Card>
  );
}

export function InstructorDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ["instructor-courses"],
    queryFn: async () =>
      (await api.get<CourseSummary[]>("/api/instructor/courses/")).data,
  });

  const courses = data ?? [];
  const published = courses.filter((c) => c.status === "published").length;
  const lessons = courses.reduce((sum, c) => sum + c.lesson_count, 0);
  const learners = courses.reduce((sum, c) => sum + c.enrolled_count, 0);

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-surface p-8 shadow-card">
        <div className="pointer-events-none absolute inset-0 bg-hero-glow" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-fg">
              Instructor Dashboard
            </h1>
            <p className="mt-1 text-muted">
              Build, publish, and grow your courses.
            </p>
          </div>
          <Link to="/instructor/courses/new">
            <Button className="gap-2">
              <Plus size={16} /> New course
            </Button>
          </Link>
        </div>
      </section>

      {/* Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard icon={LayoutGrid} label="Courses" value={courses.length} />
        <MetricCard
          icon={CheckCircle2}
          label="Published"
          value={published}
        />
        <MetricCard icon={BookOpen} label="Total lessons" value={lessons} />
        <MetricCard
          icon={Users}
          label="Total enrollments"
          value={learners.toLocaleString()}
        />
      </div>

      {/* Courses */}
      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-56" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <Card className="p-12 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand-soft-fg">
            <GraduationCap size={26} />
          </span>
          <p className="mt-4 text-lg font-bold text-fg">No courses yet</p>
          <p className="mt-1 text-sm text-muted">
            Create your first course to get started.
          </p>
          <Link to="/instructor/courses/new" className="mt-5 inline-block">
            <Button className="gap-2">
              <Plus size={16} /> Create a course
            </Button>
          </Link>
        </Card>
      ) : (
        <Stagger className="grid gap-5 sm:grid-cols-2">
          {courses.map((c) => (
            <StaggerItem key={c.id}>
              <Card
                interactive
                className="flex h-full flex-col overflow-hidden"
              >
                <div className="relative">
                  {c.image_url ? (
                    <img
                      src={c.image_url}
                      alt={c.title}
                      loading="lazy"
                      className="h-36 w-full object-cover"
                    />
                  ) : (
                    <CourseIcon
                      title={c.title}
                      category={c.category?.name}
                      thumbnail={c.thumbnail}
                      className="h-36 w-full"
                      iconSize={40}
                    />
                  )}
                  <span className="absolute right-3 top-3">
                    <Badge tone={c.status === "published" ? "green" : "amber"}>
                      {c.status}
                    </Badge>
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-3 p-6">
                  <div>
                    <h3 className="text-lg font-bold text-fg">{c.title}</h3>
                    <p className="mt-1 line-clamp-2 text-sm text-muted">
                      {c.subtitle || c.description || "No description."}
                    </p>
                  </div>
                  <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border pt-3 text-xs text-muted">
                    <span className="font-semibold text-fg">
                      {LEVEL_LABEL[c.level] ?? c.level}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <BookOpen size={13} /> {c.lesson_count} lessons
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users size={13} /> {c.enrolled_count.toLocaleString()}{" "}
                      enrolled
                    </span>
                  </div>
                  <Link to={`/instructor/courses/${c.slug}`}>
                    <Button variant="outline" className="w-full">
                      Manage course
                    </Button>
                  </Link>
                </div>
              </Card>
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </div>
  );
}
