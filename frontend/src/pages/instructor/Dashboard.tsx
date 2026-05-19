import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, apiError } from "../../api/client";
import type { CourseSummary } from "../../api/types";
import {
  Badge,
  Button,
  Card,
  Field,
  Input,
  Spinner,
  Textarea,
} from "../../components/ui";

export function InstructorDashboard() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["instructor-courses"],
    queryFn: async () =>
      (await api.get<CourseSummary[]>("/api/instructor/courses/")).data,
  });

  const create = useMutation({
    mutationFn: async () =>
      (
        await api.post<CourseSummary>("/api/courses/", {
          title,
          description,
        })
      ).data,
    onSuccess: (course) => {
      qc.invalidateQueries({ queryKey: ["instructor-courses"] });
      navigate(`/instructor/courses/${course.slug}`);
    },
  });

  if (isLoading) return <Spinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Instructor Dashboard</h1>
        <Button onClick={() => setShowForm((s) => !s)}>
          {showForm ? "Cancel" : "+ New course"}
        </Button>
      </div>

      {showForm && (
        <Card className="space-y-4 p-6">
          <Field label="Course title">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Intro to TypeScript"
            />
          </Field>
          <Field label="Description">
            <Textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Field>
          {create.isError && (
            <p className="text-sm text-red-600">
              {apiError(create.error)}
            </p>
          )}
          <Button
            onClick={() => create.mutate()}
            disabled={!title || create.isPending}
          >
            {create.isPending ? "Creating…" : "Create draft"}
          </Button>
        </Card>
      )}

      {!data || data.length === 0 ? (
        <Card className="p-10 text-center text-slate-500">
          No courses yet. Create your first course above.
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {data.map((c) => (
            <Card key={c.id} className="space-y-3 p-6">
              <div className="flex items-start justify-between">
                <h3 className="text-lg font-semibold">{c.title}</h3>
                <Badge tone={c.status === "published" ? "green" : "amber"}>
                  {c.status}
                </Badge>
              </div>
              <p className="line-clamp-2 text-sm text-slate-500">
                {c.description || "No description."}
              </p>
              <p className="text-xs text-slate-400">
                {c.lesson_count} lessons
              </p>
              <Link to={`/instructor/courses/${c.slug}`}>
                <Button variant="outline" className="w-full">
                  Manage
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
