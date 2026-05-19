import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import type { Enrollment } from "../../api/types";
import { Badge, Button, Card, ProgressBar, Spinner } from "../../components/ui";

export function MyLearning() {
  const { data, isLoading } = useQuery({
    queryKey: ["enrollments"],
    queryFn: async () =>
      (await api.get<Enrollment[]>("/api/enrollments/")).data,
  });

  if (isLoading) return <Spinner />;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">My Learning</h1>

      {!data || data.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-slate-500">
            You haven’t enrolled in any courses yet.
          </p>
          <Link to="/" className="mt-3 inline-block">
            <Button>Browse catalog</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {data.map((e) => {
            const firstLesson = e.course.lesson_count > 0;
            return (
              <Card key={e.id} className="space-y-4 p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-semibold">
                      {e.course.title}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {e.course.instructor_name}
                    </p>
                  </div>
                  {e.completed ? (
                    <Badge tone="green">Completed</Badge>
                  ) : (
                    <Badge tone="amber">In progress</Badge>
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>
                      {e.progress.viewed}/{e.progress.total} lessons
                    </span>
                    <span>{e.progress.percent}%</span>
                  </div>
                  <ProgressBar percent={e.progress.percent} />
                </div>

                <div className="flex gap-2">
                  <Link
                    to={`/courses/${e.course.slug}`}
                    className="flex-1"
                  >
                    <Button variant="outline" className="w-full">
                      Course
                    </Button>
                  </Link>
                  {firstLesson && (
                    <Link
                      to={`/learn/${e.course.slug}`}
                      className="flex-1"
                    >
                      <Button className="w-full">Continue</Button>
                    </Link>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
