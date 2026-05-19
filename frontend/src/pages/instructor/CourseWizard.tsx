import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { Image as ImageIcon } from "lucide-react";
import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, apiError } from "../../api/client";
import type { Category, CourseSummary } from "../../api/types";
import {
  Button,
  Card,
  Field,
  Input,
  Select,
  Stepper,
  Textarea,
} from "../../components/ui";

const STEPS = ["Details", "Category", "Thumbnail", "First lesson"];

export function CourseWizard() {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const pdfRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [thumbPreview, setThumbPreview] = useState<string | null>(null);
  const [lessonTitle, setLessonTitle] = useState("");

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () =>
      (await api.get<Category[]>("/api/categories/")).data,
  });

  const canNext =
    step === 0 ? title.trim().length > 0 : true;
  const isLast = step === STEPS.length - 1;

  function onThumbChange() {
    const file = fileRef.current?.files?.[0];
    if (thumbPreview) URL.revokeObjectURL(thumbPreview);
    setThumbPreview(file ? URL.createObjectURL(file) : null);
  }

  async function finish() {
    setError("");
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("title", title.trim());
      fd.append("description", description.trim());
      if (categoryId) fd.append("category_id", categoryId);
      const thumb = fileRef.current?.files?.[0];
      if (thumb) fd.append("thumbnail", thumb);
      // status omitted: courses are created as draft by default.

      const course = (
        await api.post<CourseSummary>("/api/courses/", fd)
      ).data;

      const pdf = pdfRef.current?.files?.[0];
      if (lessonTitle.trim() && pdf) {
        const lf = new FormData();
        lf.append("title", lessonTitle.trim());
        lf.append("order", "1");
        lf.append("pdf", pdf);
        await api.post(`/api/courses/${course.slug}/lessons/`, lf);
      }

      navigate(`/instructor/courses/${course.slug}`);
    } catch (err) {
      setError(apiError(err, "Could not create the course."));
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          to="/instructor"
          className="text-sm text-muted hover:text-brand"
        >
          ← Dashboard
        </Link>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Create a new course
        </h1>
        <p className="mt-1 text-muted">
          It saves as a draft. You can publish it any time from the editor.
        </p>
      </div>

      <Stepper steps={STEPS} current={step} />

      <Card className="p-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
          >
            {step === 0 && (
              <>
                <Field label="Course title">
                  <Input
                    autoFocus
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Modern React from Scratch"
                  />
                </Field>
                <Field
                  label="Description"
                  hint="What will students learn? Shown on the catalog card."
                >
                  <Textarea
                    rows={5}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="A short, compelling overview of the course."
                  />
                </Field>
              </>
            )}

            {step === 1 && (
              <Field
                label="Category"
                hint="Helps learners find this course in the catalog."
              >
                <Select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  <option value="">No category</option>
                  {categories?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
            )}

            {step === 2 && (
              <div className="space-y-3">
                <Field
                  label="Thumbnail"
                  hint="Optional. A generated cover is used if you skip this."
                >
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    onChange={onThumbChange}
                    className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-brand file:px-4 file:py-2 file:font-semibold file:text-brand-fg"
                  />
                </Field>
                <div className="overflow-hidden rounded-xl border border-border">
                  {thumbPreview ? (
                    <img
                      src={thumbPreview}
                      alt="Thumbnail preview"
                      className="h-48 w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-48 w-full items-center justify-center bg-surface-2 text-muted">
                      <ImageIcon size={40} strokeWidth={1.75} />
                    </div>
                  )}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <p className="text-sm text-muted">
                  Optionally add your first lesson now. You can add more
                  later in the course editor.
                </p>
                <Field label="Lesson title">
                  <Input
                    value={lessonTitle}
                    onChange={(e) => setLessonTitle(e.target.value)}
                    placeholder="e.g. Introduction and setup"
                  />
                </Field>
                <Field label="Lesson PDF">
                  <input
                    ref={pdfRef}
                    type="file"
                    accept="application/pdf"
                    className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-brand file:px-4 file:py-2 file:font-semibold file:text-brand-fg"
                  />
                </Field>
                <p className="text-xs text-faint">
                  Add both a title and a PDF to include the lesson, or
                  leave blank and skip.
                </p>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {error && (
          <p className="mt-4 text-sm text-danger">{error}</p>
        )}

        <div className="mt-6 flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0 || busy}
          >
            ← Back
          </Button>
          {isLast ? (
            <Button onClick={finish} disabled={busy}>
              {busy ? "Creating…" : "Create course"}
            </Button>
          ) : (
            <Button
              onClick={() => setStep((s) => s + 1)}
              disabled={!canNext}
            >
              Continue →
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
