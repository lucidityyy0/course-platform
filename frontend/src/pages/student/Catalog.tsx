import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  Clock,
  GraduationCap,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import type { Category, CourseSummary, Paginated } from "../../api/types";
import { Card, Skeleton, Stagger, StaggerItem } from "../../components/ui";
import { CourseIcon } from "../../components/CourseIcon";

const LEVEL_LABEL: Record<string, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

function CourseCard({ course }: { course: CourseSummary }) {
  return (
    <Link to={`/courses/${course.slug}`} className="block h-full">
      <Card interactive className="flex h-full flex-col overflow-hidden">
        <div className="relative">
          {course.image_url ? (
            <img
              src={course.image_url}
              alt={course.title}
              loading="lazy"
              className="h-40 w-full object-cover"
            />
          ) : (
            <CourseIcon
              title={course.title}
              category={course.category?.name}
              thumbnail={course.thumbnail}
              className="h-40 w-full"
              iconSize={44}
            />
          )}
          {course.category && (
            <span className="absolute left-3 top-3 rounded-full bg-surface/90 px-3 py-1 text-xs font-semibold text-fg backdrop-blur">
              {course.category.name}
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-2 p-5">
          <h3 className="text-lg font-bold leading-snug text-fg">
            {course.title}
          </h3>
          <p className="line-clamp-2 flex-1 text-sm text-muted">
            {course.subtitle || course.description}
          </p>
          <div className="flex items-center gap-2 pt-1 text-xs text-muted">
            <GraduationCap size={14} className="text-brand" />
            <span>{course.instructor_name}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border pt-3 text-xs text-muted">
            <span className="font-semibold text-fg">
              {LEVEL_LABEL[course.level] ?? course.level}
            </span>
            <span className="inline-flex items-center gap-1">
              <BookOpen size={13} /> {course.lesson_count} lessons
            </span>
            {course.estimated_hours > 0 && (
              <span className="inline-flex items-center gap-1">
                <Clock size={13} /> {course.estimated_hours}h
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Users size={13} /> {course.enrolled_count.toLocaleString()}
            </span>
          </div>
        </div>
      </Card>
    </Link>
  );
}

export function Catalog() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () =>
      (await api.get<Category[]>("/api/categories/")).data,
  });

  const { data, isLoading } = useQuery({
    queryKey: ["courses", search, category],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (category) params.set("category", category);
      return (
        await api.get<Paginated<CourseSummary>>(
          `/api/courses/?${params.toString()}`,
        )
      ).data;
    },
  });

  const courses = data?.results ?? [];

  return (
    <div className="space-y-10">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-surface p-8 shadow-card sm:p-12">
        <div className="pointer-events-none absolute inset-0 bg-hero-glow" />
        <div className="relative max-w-2xl space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-soft-fg">
            <Sparkles size={14} /> Learn job-ready skills
          </span>
          <h1 className="text-4xl font-bold tracking-tight text-fg sm:text-5xl">
            Build skills that move your career forward
          </h1>
          <p className="text-lg text-muted">
            Hands-on courses with real projects, downloadable resources,
            and a verifiable certificate. Learn at your own pace, free.
          </p>
          <div className="relative max-w-xl pt-2">
            <Search
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-faint"
            />
            <input
              placeholder="What do you want to learn?"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-full border border-border bg-surface py-3 pl-11 pr-4 text-sm text-fg shadow-card outline-none transition placeholder:text-faint focus:border-brand focus:ring-2 focus:ring-brand/30"
            />
          </div>
        </div>
      </section>

      {/* Category filter chips */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setCategory("")}
          className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
            category === ""
              ? "bg-brand text-brand-fg"
              : "border border-border bg-surface text-muted hover:text-fg"
          }`}
        >
          All categories
        </button>
        {categories?.map((c) => (
          <button
            key={c.id}
            onClick={() => setCategory(c.slug)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
              category === c.slug
                ? "bg-brand text-brand-fg"
                : "border border-border bg-surface text-muted hover:text-fg"
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-80" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <p className="py-16 text-center text-faint">No courses found.</p>
      ) : (
        <>
          <p className="text-sm text-muted">
            Showing{" "}
            <span className="font-semibold text-fg">{courses.length}</span>{" "}
            {courses.length === 1 ? "course" : "courses"}
          </p>
          <Stagger className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <StaggerItem key={course.id}>
                <CourseCard course={course} />
              </StaggerItem>
            ))}
          </Stagger>
        </>
      )}
    </div>
  );
}
