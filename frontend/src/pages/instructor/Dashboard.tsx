import { useQuery } from "@tanstack/react-query";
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

export function InstructorDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ["instructor-courses"],
    queryFn: async () =>
      (await api.get<CourseSummary[]>("/api/instructor/courses/")).data,
  });

  const published = data?.filter((c) => c.status === "published").length ?? 0;
  const lessons =
    data?.reduce((sum, c) => sum + c.lesson_count, 0) ?? 0;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-8 shadow-card">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">
              Instructor Dashboard
            </h1>
            <p className="mt-1 text-muted">
              Build, publish, and manage your courses.
            </p>
          </div>
          <Link to="/instructor/courses/new">
            <Button>+ New course</Button>
          </Link>
        </div>

        {data && data.length > 0 && (
          <div className="mt-6 grid grid-cols-3 gap-4">
            {[
              { label: "Courses", value: data.length },
              { label: "Published", value: published },
              { label: "Total lessons", value: lessons },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-xl border border-border bg-surface-2 p-4"
              >
                <p className="text-2xl font-bold">{s.value}</p>
                <p className="text-xs text-muted">{s.label}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      ) : !data || data.length === 0 ? (
        <Card className="p-12 text-center">
          <p className="text-lg font-semibold">No courses yet</p>
          <p className="mt-1 text-sm text-muted">
            Create your first course to get started.
          </p>
          <Link
            to="/instructor/courses/new"
            className="mt-4 inline-block"
          >
            <Button>+ Create a course</Button>
          </Link>
        </Card>
      ) : (
        <Stagger className="grid gap-4 sm:grid-cols-2">
          {data.map((c) => (
            <StaggerItem key={c.id}>
              <Card interactive className="h-full space-y-3 p-6">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-semibold">{c.title}</h3>
                  <Badge
                    tone={c.status === "published" ? "green" : "amber"}
                  >
                    {c.status}
                  </Badge>
                </div>
                <p className="line-clamp-2 text-sm text-muted">
                  {c.description || "No description."}
                </p>
                <p className="text-xs text-faint">
                  {c.lesson_count} lessons
                </p>
                <Link to={`/instructor/courses/${c.slug}`}>
                  <Button variant="outline" className="w-full">
                    Manage
                  </Button>
                </Link>
              </Card>
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </div>
  );
}
