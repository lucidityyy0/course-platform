import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, apiError } from "../../api/client";
import type { CourseDetail as TCourseDetail } from "../../api/types";
import { useAuth } from "../../auth/AuthContext";
import { Badge, Button, Card, Spinner } from "../../components/ui";
import { CourseIcon } from "../../components/CourseIcon";

export function CourseDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: course, isLoading } = useQuery({
    queryKey: ["course", slug],
    queryFn: async () =>
      (await api.get<TCourseDetail>(`/api/courses/${slug}/`)).data,
  });

  const enroll = useMutation({
    mutationFn: async () =>
      (await api.post(`/api/courses/${slug}/enroll/`)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["course", slug] });
      navigate("/my-learning");
    },
  });

  if (isLoading) return <Spinner />;
  if (!course)
    return <p className="text-center text-faint">Course not found.</p>;

  const canEnroll =
    user?.role === "student" && !course.is_enrolled;

  return (
    <div className="space-y-6">
      <Link to="/" className="text-sm text-muted hover:text-brand">
        ← Back to catalog
      </Link>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-6 p-8 md:flex-row md:items-start">
          <CourseIcon
            title={course.title}
            category={course.category?.name}
            thumbnail={course.thumbnail}
            className="h-28 w-28 flex-none rounded-xl"
            iconSize={44}
          />
          <div className="flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {course.category && (
                <Badge tone="sky">{course.category.name}</Badge>
              )}
              {course.status === "draft" && (
                <Badge tone="amber">Draft</Badge>
              )}
              {course.is_enrolled && (
                <Badge tone="green">Enrolled</Badge>
              )}
            </div>
            <h1 className="text-3xl font-bold">{course.title}</h1>
            <p className="text-muted">{course.description}</p>
            <p className="text-sm text-faint">
              By {course.instructor_name} · {course.lessons.length} lessons
              {course.has_final_quiz && " · final exam"}
            </p>

            <div className="pt-2">
              {canEnroll && (
                <Button
                  onClick={() => enroll.mutate()}
                  disabled={enroll.isPending}
                >
                  {enroll.isPending ? "Enrolling…" : "Enroll now"}
                </Button>
              )}
              {course.is_enrolled && (
                <Link to="/my-learning">
                  <Button>Go to My Learning</Button>
                </Link>
              )}
              {course.is_owner && (
                <Link to={`/instructor/courses/${course.slug}`}>
                  <Button variant="outline">Edit course</Button>
                </Link>
              )}
              {!user && (
                <Link to="/login">
                  <Button>Log in to enroll</Button>
                </Link>
              )}
            </div>
            {enroll.isError && (
              <p className="text-sm text-danger">
                {apiError(enroll.error)}
              </p>
            )}
          </div>
        </div>
      </Card>

      <div>
        <h2 className="mb-3 text-xl font-semibold">Curriculum</h2>
        <div className="space-y-2">
          {course.lessons.map((lesson, i) => (
            <Card
              key={lesson.id}
              className="flex items-center justify-between p-4"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-2 text-xs font-semibold text-muted">
                  {i + 1}
                </span>
                <span className="font-medium">{lesson.title}</span>
                {lesson.has_quiz && <Badge tone="sky">Quiz</Badge>}
              </div>
              {course.is_enrolled ? (
                <Link
                  to={`/learn/${course.slug}/lesson/${lesson.id}`}
                  className="text-sm font-medium text-brand"
                >
                  Open →
                </Link>
              ) : (
                <span className="text-xs text-faint">Locked</span>
              )}
            </Card>
          ))}
          {course.lessons.length === 0 && (
            <p className="text-sm text-faint">
              No lessons yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
