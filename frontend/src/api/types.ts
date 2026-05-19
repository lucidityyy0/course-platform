export type Role = "student" | "instructor";

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: Role;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
}

export type CourseLevel = "beginner" | "intermediate" | "advanced";

export interface CourseSummary {
  id: number;
  title: string;
  subtitle: string;
  slug: string;
  description: string;
  level: CourseLevel;
  estimated_hours: number;
  language: string;
  image_url: string;
  category: Category | null;
  thumbnail: string | null;
  status: "draft" | "published";
  instructor_name: string;
  lesson_count: number;
  enrolled_count: number;
  created_at: string;
}

export interface Instructor {
  id: number;
  name: string;
  headline: string;
  bio: string;
  organization: string;
  avatar_url: string;
  course_count: number;
  learner_count: number;
}

export interface Lesson {
  id: number;
  title: string;
  order: number;
  has_quiz: boolean;
  quiz_id: number | null;
  created_at: string;
}

export interface CourseDetail extends CourseSummary {
  long_description: string;
  what_you_will_learn: string[];
  skills: string[];
  prerequisites: string;
  lessons: Lesson[];
  instructor: Instructor;
  has_final_quiz: boolean;
  final_quiz_id: number | null;
  is_enrolled: boolean;
  is_owner: boolean;
}

export interface Progress {
  total: number;
  viewed: number;
  percent: number;
}

export interface Enrollment {
  id: number;
  course: CourseSummary;
  enrolled_at: string;
  completed: boolean;
  completed_at: string | null;
  progress: Progress;
}

export interface Choice {
  id: number;
  text: string;
  is_correct?: boolean;
}

export type QuestionType = "single" | "multi" | "truefalse";

export interface Question {
  id: number;
  text: string;
  question_type: QuestionType;
  order: number;
  choices: Choice[];
}

export interface Quiz {
  id: number;
  title: string;
  passing_score: number;
  max_attempts: number | null;
  is_final: boolean;
  course_slug: string;
  questions: Question[];
}

export interface QuizAttempt {
  id: number;
  score: number;
  passed: boolean;
  attempt_number: number;
  started_at: string;
  submitted_at: string | null;
}

export interface SubmitResult {
  score: number;
  passed: boolean;
  correct: number;
  total: number;
  attempt_number: number;
  certificate_id: number | null;
  attempt: QuizAttempt;
}

export interface Certificate {
  id: number;
  serial: string;
  course_title: string;
  course_slug: string;
  student_name: string;
  issued_at: string;
}

export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
