import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import type { Category, CourseSummary, Paginated } from "../../api/types";
import { Badge, Card, Input, Select, Spinner } from "../../components/ui";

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
      <div>
        <h1 className="text-3xl font-bold">Explore courses</h1>
        <p className="mt-1 text-slate-500">
          Learn something new — enroll, study, and earn a certificate.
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
        <Spinner />
      ) : !data || data.results.length === 0 ? (
        <p className="py-16 text-center text-slate-400">
          No courses found.
        </p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.results.map((course) => (
            <Link key={course.id} to={`/courses/${course.slug}`}>
              <Card className="flex h-full flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex h-32 items-center justify-center bg-gradient-to-br from-sky-500 to-brand-dark text-3xl font-bold text-white">
                  {course.title.slice(0, 1)}
                </div>
                <div className="flex flex-1 flex-col gap-2 p-5">
                  <div className="flex items-center gap-2">
                    {course.category && (
                      <Badge tone="sky">{course.category.name}</Badge>
                    )}
                    <Badge>{course.lesson_count} lessons</Badge>
                  </div>
                  <h3 className="text-lg font-semibold">{course.title}</h3>
                  <p className="line-clamp-2 flex-1 text-sm text-slate-500">
                    {course.description}
                  </p>
                  <p className="text-xs text-slate-400">
                    By {course.instructor_name}
                  </p>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
