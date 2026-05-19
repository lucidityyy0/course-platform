import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Award,
  BarChart3,
  BookOpen,
  Check,
  ChevronRight,
  Clock,
  FileText,
  Globe,
  GraduationCap,
  Lock,
  PlayCircle,
  Users,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, apiError } from "../../api/client";
import type { CourseDetail as TCourseDetail } from "../../api/types";
import { useAuth } from "../../auth/AuthContext";
import { Badge, Button, Card, Spinner } from "../../components/ui";
import { CourseIcon } from "../../components/CourseIcon";

const LEVEL_LABEL: Record<string, string> = {
  beginner: "Beginner level",
  intermediate: "Intermediate level",
  advanced: "Advanced level",
};

function CourseArt({
  course,
  className,
  iconSize = 56,
}: {
  course: TCourseDetail;
  className?: string;
  iconSize?: number;
}) {
  if (course.image_url) {
    return (
      <img
        src={course.image_url}
        alt={course.title}
        loading="lazy"
        className={`object-cover ${className ?? ""}`}
      />
    );
  }
  return (
    <CourseIcon
      title={course.title}
      category={course.category?.name}
      thumbnail={course.thumbnail}
      className={className}
      iconSize={iconSize}
    />
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-brand-soft text-brand-soft-fg">
        <Icon size={18} strokeWidth={2} />
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-fg">{value}</p>
        <p className="text-xs text-muted">{label}</p>
      </div>
    </div>
  );
}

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

  const canEnroll = user?.role === "student" && !course.is_enrolled;
  const hours = course.estimated_hours
    ? `${course.estimated_hours} hours`
    : "Self-paced";

  const PrimaryCta = () => (
    <>
      {canEnroll && (
        <Button
          className="w-full sm:w-auto"
          onClick={() => enroll.mutate()}
          disabled={enroll.isPending}
        >
          {enroll.isPending ? "Enrolling…" : "Enroll for free"}
        </Button>
      )}
      {course.is_enrolled && (
        <Link to="/my-learning" className="block">
          <Button className="w-full sm:w-auto">Go to My Learning</Button>
        </Link>
      )}
      {course.is_owner && (
        <Link to={`/instructor/courses/${course.slug}`} className="block">
          <Button variant="outline" className="w-full sm:w-auto">
            Edit course
          </Button>
        </Link>
      )}
      {!user && (
        <Link to="/login" className="block">
          <Button className="w-full sm:w-auto">Log in to enroll</Button>
        </Link>
      )}
    </>
  );

  return (
    <div className="space-y-10">
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
        <Link to="/" className="hover:text-brand">
          Catalog
        </Link>
        {course.category && (
          <>
            <ChevronRight size={14} className="text-faint" />
            <span>{course.category.name}</span>
          </>
        )}
        <ChevronRight size={14} className="text-faint" />
        <span className="font-medium text-fg">{course.title}</span>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-surface shadow-card">
        <div className="pointer-events-none absolute inset-0 bg-hero-glow" />
        <div className="relative grid gap-8 p-6 sm:p-10 lg:grid-cols-[1fr_400px]">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              {course.category && (
                <Badge tone="sky">{course.category.name}</Badge>
              )}
              <Badge tone="slate">
                {LEVEL_LABEL[course.level] ?? course.level}
              </Badge>
              {course.status === "draft" && (
                <Badge tone="amber">Draft</Badge>
              )}
              {course.is_enrolled && <Badge tone="green">Enrolled</Badge>}
            </div>

            <div>
              <h1 className="text-3xl font-bold tracking-tight text-fg sm:text-4xl lg:text-5xl">
                {course.title}
              </h1>
              {course.subtitle && (
                <p className="mt-3 max-w-2xl text-lg text-muted">
                  {course.subtitle}
                </p>
              )}
            </div>

            <div className="flex items-center gap-3">
              {course.instructor?.avatar_url ? (
                <img
                  src={course.instructor.avatar_url}
                  alt={course.instructor.name}
                  className="h-11 w-11 rounded-full object-cover ring-2 ring-border"
                />
              ) : (
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft text-brand-soft-fg">
                  <GraduationCap size={20} />
                </span>
              )}
              <div className="text-sm">
                <p className="font-semibold text-fg">
                  {course.instructor?.name ?? course.instructor_name}
                </p>
                <p className="text-muted">
                  {course.instructor?.headline ?? "Instructor"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Users size={16} className="text-brand" />
                <span className="font-semibold text-fg">
                  {course.enrolled_count.toLocaleString()}
                </span>{" "}
                enrolled
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BookOpen size={16} className="text-brand" />
                {course.lesson_count} lessons
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock size={16} className="text-brand" />
                {hours}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe size={16} className="text-brand" />
                {course.language}
              </span>
            </div>

            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
              <PrimaryCta />
              {!course.is_enrolled && (
                <span className="text-sm text-muted">
                  Full access. No payment required.
                </span>
              )}
            </div>
            {enroll.isError && (
              <p className="text-sm text-danger">{apiError(enroll.error)}</p>
            )}
          </div>

          {/* Floating media / facts card */}
          <Card className="h-fit overflow-hidden">
            <CourseArt
              course={course}
              className="aspect-video w-full"
              iconSize={64}
            />
            <div className="space-y-4 p-6">
              <div className="grid grid-cols-2 gap-4">
                <Stat
                  icon={BarChart3}
                  label="Difficulty"
                  value={LEVEL_LABEL[course.level]?.replace(
                    " level",
                    "",
                  ) ?? course.level}
                />
                <Stat icon={Clock} label="Duration" value={hours} />
                <Stat
                  icon={BookOpen}
                  label="Lessons"
                  value={`${course.lesson_count} lessons`}
                />
                <Stat
                  icon={Award}
                  label="Certificate"
                  value={course.has_final_quiz ? "Included" : "On request"}
                />
              </div>
              <div className="border-t border-border pt-4">
                <PrimaryCta />
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* What you'll learn */}
      {course.what_you_will_learn?.length > 0 && (
        <section>
          <Card className="p-6 sm:p-8">
            <h2 className="text-2xl font-bold tracking-tight text-fg">
              What you'll learn
            </h2>
            <ul className="mt-6 grid gap-x-8 gap-y-4 sm:grid-cols-2">
              {course.what_you_will_learn.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-full bg-accent-soft text-accent-soft-fg">
                    <Check size={13} strokeWidth={3} />
                  </span>
                  <span className="text-sm text-fg">{item}</span>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}

      {/* Skills */}
      {course.skills?.length > 0 && (
        <section>
          <h2 className="text-xl font-bold tracking-tight text-fg">
            Skills you'll gain
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {course.skills.map((skill) => (
              <span
                key={skill}
                className="rounded-full border border-border bg-surface px-4 py-1.5 text-sm font-medium text-fg shadow-card"
              >
                {skill}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* About */}
      {course.long_description && (
        <section>
          <h2 className="text-2xl font-bold tracking-tight text-fg">
            About this course
          </h2>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted">
            {course.long_description}
          </p>
        </section>
      )}

      {/* Curriculum */}
      <section>
        <div className="flex items-baseline justify-between">
          <h2 className="text-2xl font-bold tracking-tight text-fg">
            Curriculum
          </h2>
          <span className="text-sm text-muted">
            {course.lesson_count} lessons
          </span>
        </div>
        <div className="mt-5 space-y-3">
          {course.lessons.map((lesson, i) => (
            <Card
              key={lesson.id}
              className="flex items-center justify-between gap-4 p-4 sm:p-5"
            >
              <div className="flex min-w-0 items-center gap-4">
                <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-surface-2 text-sm font-bold text-muted">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-fg">
                    {lesson.title}
                  </p>
                  <p className="flex items-center gap-2 text-xs text-muted">
                    <FileText size={13} /> Reading
                    {lesson.has_quiz && (
                      <>
                        <span className="text-faint">·</span>
                        <span className="text-brand">Quiz included</span>
                      </>
                    )}
                  </p>
                </div>
              </div>
              {course.is_enrolled ? (
                <Link
                  to={`/learn/${course.slug}/lesson/${lesson.id}`}
                  className="inline-flex flex-none items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
                >
                  <PlayCircle size={16} /> Open
                </Link>
              ) : (
                <span className="inline-flex flex-none items-center gap-1.5 text-xs text-faint">
                  <Lock size={13} /> Locked
                </span>
              )}
            </Card>
          ))}
          {course.lessons.length === 0 && (
            <p className="text-sm text-faint">No lessons yet.</p>
          )}
        </div>
      </section>

      {/* Prerequisites */}
      {course.prerequisites && (
        <section>
          <Card className="flex items-start gap-4 p-6">
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-warn-soft text-warn-soft-fg">
              <GraduationCap size={20} />
            </span>
            <div>
              <h2 className="text-lg font-bold text-fg">Prerequisites</h2>
              <p className="mt-1 text-sm text-muted">
                {course.prerequisites}
              </p>
            </div>
          </Card>
        </section>
      )}

      {/* Instructor */}
      {course.instructor && (
        <section>
          <h2 className="text-2xl font-bold tracking-tight text-fg">
            Your instructor
          </h2>
          <Card className="mt-4 flex flex-col gap-5 p-6 sm:flex-row sm:items-start sm:p-8">
            {course.instructor.avatar_url ? (
              <img
                src={course.instructor.avatar_url}
                alt={course.instructor.name}
                className="h-20 w-20 flex-none rounded-full object-cover ring-2 ring-border"
              />
            ) : (
              <span className="flex h-20 w-20 flex-none items-center justify-center rounded-full bg-brand-soft text-brand-soft-fg">
                <GraduationCap size={32} />
              </span>
            )}
            <div className="space-y-2">
              <div>
                <p className="text-lg font-bold text-fg">
                  {course.instructor.name}
                </p>
                <p className="text-sm text-muted">
                  {course.instructor.headline}
                  {course.instructor.organization &&
                    ` · ${course.instructor.organization}`}
                </p>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen size={15} className="text-brand" />
                  {course.instructor.course_count} courses
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users size={15} className="text-brand" />
                  {course.instructor.learner_count.toLocaleString()} learners
                </span>
              </div>
              {course.instructor.bio && (
                <p className="max-w-2xl pt-1 text-sm leading-relaxed text-muted">
                  {course.instructor.bio}
                </p>
              )}
            </div>
          </Card>
        </section>
      )}
    </div>
  );
}
