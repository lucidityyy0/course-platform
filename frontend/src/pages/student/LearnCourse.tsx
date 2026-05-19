import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../../api/client";
import type { CourseDetail } from "../../api/types";
import { Badge, Button, Card, Spinner } from "../../components/ui";

function PdfViewer({ lessonId }: { lessonId: number }) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let revoked: string | null = null;
    setUrl(null);
    setError(false);
    api
      .get(`/api/lessons/${lessonId}/pdf/`, { responseType: "blob" })
      .then((res) => {
        const blobUrl = URL.createObjectURL(res.data as Blob);
        revoked = blobUrl;
        setUrl(blobUrl);
      })
      .catch(() => setError(true));
    return () => {
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [lessonId]);

  if (error)
    return (
      <div className="flex h-[600px] items-center justify-center text-faint">
        Could not load PDF.
      </div>
    );
  if (!url)
    return (
      <div className="flex h-[600px] items-center justify-center text-faint">
        Loading PDF…
      </div>
    );
  return (
    <iframe
      title="lesson"
      src={url}
      className="h-[600px] w-full rounded-lg border border-border"
    />
  );
}

export function LearnCourse() {
  const { slug, lessonId } = useParams<{
    slug: string;
    lessonId?: string;
  }>();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: course, isLoading } = useQuery({
    queryKey: ["course", slug],
    queryFn: async () =>
      (await api.get<CourseDetail>(`/api/courses/${slug}/`)).data,
  });

  const activeId = lessonId
    ? Number(lessonId)
    : course?.lessons[0]?.id;

  const complete = useMutation({
    mutationFn: async (id: number) =>
      api.post(`/api/lessons/${id}/complete/`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["enrollments"] });
    },
  });

  if (isLoading) return <Spinner />;
  if (!course)
    return <p className="text-center text-faint">Not found.</p>;
  if (!course.is_enrolled)
    return (
      <Card className="p-10 text-center">
        <p className="text-muted">Enroll to access this course.</p>
        <Link to={`/courses/${slug}`} className="mt-3 inline-block">
          <Button>View course</Button>
        </Link>
      </Card>
    );

  const active = course.lessons.find((l) => l.id === activeId);

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      <aside className="space-y-2">
        <Link
          to={`/courses/${slug}`}
          className="text-sm text-muted hover:text-brand"
        >
          ← {course.title}
        </Link>
        <Card className="divide-y divide-border">
          {course.lessons.map((l, i) => (
            <button
              key={l.id}
              onClick={() =>
                navigate(`/learn/${slug}/lesson/${l.id}`)
              }
              className={`flex w-full items-center gap-2 px-4 py-3 text-left text-sm ${
                l.id === activeId
                  ? "bg-brand-soft font-medium text-brand"
                  : "hover:bg-surface-2"
              }`}
            >
              <span className="text-xs text-faint">{i + 1}.</span>
              <span className="flex-1">{l.title}</span>
              {l.has_quiz && <Badge tone="sky">Q</Badge>}
            </button>
          ))}
          {course.has_final_quiz && course.final_quiz_id && (
            <Link
              to={`/quiz/${course.final_quiz_id}`}
              className="block px-4 py-3 text-sm font-medium text-brand hover:bg-surface-2"
            >
              🏆 Final Exam
            </Link>
          )}
        </Card>
      </aside>

      <section className="space-y-4">
        {active ? (
          <>
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold">{active.title}</h1>
              <Button
                onClick={() => complete.mutate(active.id)}
                disabled={complete.isPending}
              >
                {complete.isSuccess
                  ? "Marked ✓"
                  : "Mark complete"}
              </Button>
            </div>
            <PdfViewer lessonId={active.id} />
            {active.has_quiz && active.quiz_id && (
              <Card className="flex items-center justify-between p-5">
                <div>
                  <p className="font-medium">Practice quiz</p>
                  <p className="text-sm text-muted">
                    Test what you learned in this lesson.
                  </p>
                </div>
                <Link to={`/quiz/${active.quiz_id}`}>
                  <Button>Take quiz</Button>
                </Link>
              </Card>
            )}
          </>
        ) : (
          <p className="text-faint">Select a lesson.</p>
        )}
      </section>
    </div>
  );
}
