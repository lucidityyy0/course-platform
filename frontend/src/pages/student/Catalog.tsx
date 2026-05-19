import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import type { Category, CourseSummary, Paginated } from "../../api/types";
import {
  Badge,
  Card,
  Input,
  Select,
  Skeleton,
  Stagger,
  StaggerItem,
} from "../../components/ui";
import { CourseIcon } from "../../components/CourseIcon";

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

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-8 shadow-card">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Explore courses
        </h1>
        <p className="mt-2 max-w-xl text-muted">
          Learn something new. Enroll, study, and earn a certificate at
          your own pace.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          placeholder="Search courses…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="sm:w-64">
          <Select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All categories</option>
            {categories?.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      ) : !data || data.results.length === 0 ? (
        <p className="py-16 text-center text-faint">No courses found.</p>
      ) : (
        <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.results.map((course) => (
            <StaggerItem key={course.id}>
              <Link to={`/courses/${course.slug}`} className="block h-full">
                <Card
                  interactive
                  className="flex h-full flex-col overflow-hidden"
                >
                  <CourseIcon
                    title={course.title}
                    category={course.category?.name}
                    thumbnail={course.thumbnail}
                    className="h-32 w-full"
                    iconSize={44}
                  />
                  <div className="flex flex-1 flex-col gap-2 p-5">
                    <div className="flex items-center gap-2">
                      {course.category && (
                        <Badge tone="sky">{course.category.name}</Badge>
                      )}
                      <Badge>{course.lesson_count} lessons</Badge>
                    </div>
                    <h3 className="text-lg font-semibold">
                      {course.title}
                    </h3>
                    <p className="line-clamp-2 flex-1 text-sm text-muted">
                      {course.description}
                    </p>
                    <p className="text-xs text-faint">
                      By {course.instructor_name}
                    </p>
                  </div>
                </Card>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </div>
  );
}
