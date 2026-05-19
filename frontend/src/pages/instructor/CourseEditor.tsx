import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, apiError } from "../../api/client";
import type { Category, CourseDetail } from "../../api/types";
import {
  Badge,
  Button,
  Card,
  Field,
  Input,
  Select,
  Spinner,
  Textarea,
} from "../../components/ui";

export function CourseEditor() {
  const { slug } = useParams<{ slug: string }>();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [lessonTitle, setLessonTitle] = useState("");
  const [meta, setMeta] = useState({
    title: "",
    description: "",
    category_id: "" as string,
  });

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () =>
      (await api.get<Category[]>("/api/categories/")).data,
  });

  const { data: course, isLoading } = useQuery({
    queryKey: ["course", slug],
    queryFn: async () =>
      (await api.get<CourseDetail>(`/api/courses/${slug}/`)).data,
  });

  useEffect(() => {
    if (course) {
      setMeta({
        title: course.title,
        description: course.description,
        category_id: course.category ? String(course.category.id) : "",
      });
    }
  }, [course]);

  const saveMeta = useMutation({
    mutationFn: async (extra?: Record<string, unknown>) =>
      api.patch(`/api/courses/${slug}/`, {
        title: meta.title,
        description: meta.description,
        category_id: meta.category_id ? Number(meta.category_id) : null,
        ...extra,
      }),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["course", slug] }),
  });

  const addLesson = useMutation({
    mutationFn: async () => {
      const file = fileRef.current?.files?.[0];
      if (!file) throw new Error("Choose a PDF file");
      const fd = new FormData();
      fd.append("title", lessonTitle);
      fd.append("order", String((course?.lessons.length ?? 0) + 1));
      fd.append("pdf", file);
      return api.post(`/api/courses/${slug}/lessons/`, fd);
    },
    onSuccess: () => {
      setLessonTitle("");
      if (fileRef.current) fileRef.current.value = "";
      qc.invalidateQueries({ queryKey: ["course", slug] });
    },
  });

  const delLesson = useMutation({
    mutationFn: async (id: number) =>
      api.delete(`/api/lessons/${id}/`),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["course", slug] }),
  });

  if (isLoading) return <Spinner />;
  if (!course)
    return <p className="text-center text-slate-400">Not found.</p>;

  const published = course.status === "published";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/instructor"
          className="text-sm text-slate-500 hover:text-brand-dark"
        >
          ← Dashboard
        </Link>
        <div className="flex items-center gap-3">
          <Badge tone={published ? "green" : "amber"}>
            {course.status}
          </Badge>
          <Button
            variant={published ? "outline" : "primary"}
            onClick={() =>
              saveMeta.mutate({
                status: published ? "draft" : "published",
              })
            }
            disabled={saveMeta.isPending}
          >
            {published ? "Unpublish" : "Publish course"}
          </Button>
        </div>
      </div>

      <Card className="space-y-4 p-6">
        <h2 className="text-lg font-semibold">Course details</h2>
        <Field label="Title">
          <Input
            value={meta.title}
            onChange={(e) =>
              setMeta({ ...meta, title: e.target.value })
            }
          />
        </Field>
        <Field label="Description">
          <Textarea
            rows={3}
            value={meta.description}
            onChange={(e) =>
              setMeta({ ...meta, description: e.target.value })
            }
          />
        </Field>
        <Field label="Category">
          <Select
            value={meta.category_id}
            onChange={(e) =>
              setMeta({ ...meta, category_id: e.target.value })
            }
          >
            <option value="">— none —</option>
            {categories?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
        {saveMeta.isError && (
          <p className="text-sm text-red-600">
            {apiError(saveMeta.error)}
          </p>
        )}
        <Button
          onClick={() => saveMeta.mutate(undefined)}
          disabled={saveMeta.isPending}
        >
          {saveMeta.isPending ? "Saving…" : "Save details"}
        </Button>
      </Card>

      <Card className="space-y-4 p-6">
        <h2 className="text-lg font-semibold">Lessons</h2>
        <div className="space-y-2">
          {course.lessons.map((l, i) => (
            <div
              key={l.id}
              className="flex items-center justify-between rounded-lg border border-slate-200 p-3"
            >
              <span className="text-sm">
                <span className="text-slate-400">{i + 1}.</span>{" "}
                {l.title}{" "}
                {l.has_quiz && <Badge tone="sky">quiz</Badge>}
              </span>
              <div className="flex gap-2">
                <Link to={`/instructor/lessons/${l.id}/quiz`}>
                  <Button variant="outline">
                    {l.has_quiz ? "Edit quiz" : "Add quiz"}
                  </Button>
                </Link>
                <Button
                  variant="danger"
                  onClick={() => delLesson.mutate(l.id)}
                >
                  Delete
                </Button>
              </div>
            </div>
          ))}
          {course.lessons.length === 0 && (
            <p className="text-sm text-slate-400">No lessons yet.</p>
          )}
        </div>

        <div className="space-y-3 rounded-lg bg-slate-50 p-4">
          <p className="text-sm font-medium">Add a lesson</p>
          <Input
            placeholder="Lesson title"
            value={lessonTitle}
            onChange={(e) => setLessonTitle(e.target.value)}
          />
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf"
            className="block w-full text-sm text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-brand file:px-4 file:py-2 file:text-white"
          />
          {addLesson.isError && (
            <p className="text-sm text-red-600">
              {apiError(addLesson.error, "Upload failed")}
            </p>
          )}
          <Button
            onClick={() => addLesson.mutate()}
            disabled={!lessonTitle || addLesson.isPending}
          >
            {addLesson.isPending ? "Uploading…" : "Upload lesson"}
          </Button>
        </div>
      </Card>

      <Card className="flex items-center justify-between p-6">
        <div>
          <h2 className="text-lg font-semibold">Final exam</h2>
          <p className="text-sm text-slate-500">
            Students must pass this to earn a certificate.
          </p>
        </div>
        <Link to={`/instructor/courses/${slug}/final-quiz`}>
          <Button>
            {course.has_final_quiz ? "Edit final exam" : "Create final exam"}
          </Button>
        </Link>
      </Card>
    </div>
  );
}
