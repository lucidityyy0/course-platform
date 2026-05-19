import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, apiError } from "../../api/client";
import type { Quiz, QuizAttempt, SubmitResult } from "../../api/types";
import { Badge, Button, Card, Spinner } from "../../components/ui";

export function QuizPage() {
  const { quizId } = useParams<{ quizId: string }>();
  const qc = useQueryClient();
  const [answers, setAnswers] = useState<Record<number, number[]>>({});
  const [result, setResult] = useState<SubmitResult | null>(null);

  const { data: quiz, isLoading } = useQuery({
    queryKey: ["quiz", quizId],
    queryFn: async () =>
      (await api.get<Quiz>(`/api/quizzes/${quizId}/`)).data,
  });

  const { data: attempts } = useQuery({
    queryKey: ["attempts", quizId],
    queryFn: async () =>
      (await api.get<QuizAttempt[]>(`/api/quizzes/${quizId}/attempts/`))
        .data,
  });

  const submit = useMutation({
    mutationFn: async () => {
      const payload = {
        answers: Object.entries(answers).map(([q, sel]) => ({
          question: Number(q),
          selected_choices: sel,
        })),
      };
      return (
        await api.post<SubmitResult>(
          `/api/quizzes/${quizId}/submit/`,
          payload,
        )
      ).data;
    },
    onSuccess: (data) => {
      setResult(data);
      qc.invalidateQueries({ queryKey: ["attempts", quizId] });
      qc.invalidateQueries({ queryKey: ["enrollments"] });
      qc.invalidateQueries({ queryKey: ["certificates"] });
    },
  });

  if (isLoading) return <Spinner />;
  if (!quiz)
    return <p className="text-center text-slate-400">Quiz not found.</p>;

  const usedAttempts = attempts?.length ?? 0;
  const passedBefore = attempts?.some((a) => a.passed) ?? false;
  const outOfAttempts =
    quiz.max_attempts != null &&
    usedAttempts >= quiz.max_attempts &&
    !passedBefore;

  function toggle(
    questionId: number,
    choiceId: number,
    multi: boolean,
  ) {
    setAnswers((prev) => {
      const cur = prev[questionId] ?? [];
      if (multi) {
        return {
          ...prev,
          [questionId]: cur.includes(choiceId)
            ? cur.filter((c) => c !== choiceId)
            : [...cur, choiceId],
        };
      }
      return { ...prev, [questionId]: [choiceId] };
    });
  }

  if (result) {
    return (
      <div className="mx-auto max-w-xl">
        <Card className="space-y-4 p-8 text-center">
          <div
            className={`text-5xl ${result.passed ? "" : "grayscale"}`}
          >
            {result.passed ? "🎉" : "📝"}
          </div>
          <h1 className="text-2xl font-bold">
            {result.passed ? "Passed!" : "Not passed"}
          </h1>
          <p className="text-slate-600">
            You scored <strong>{result.score}%</strong> (
            {result.correct}/{result.total} correct). Passing score is{" "}
            {quiz.passing_score}%.
          </p>
          {result.certificate_id && (
            <div className="rounded-lg bg-green-50 p-4 text-sm text-green-700">
              🏆 You completed the course! Your certificate is ready.
              <Link
                to="/certificates"
                className="ml-1 font-semibold underline"
              >
                View certificates
              </Link>
            </div>
          )}
          <div className="flex justify-center gap-3">
            <Link to={`/courses/${quiz.course_slug}`}>
              <Button variant="outline">Back to course</Button>
            </Link>
            {!result.passed && !outOfAttempts && (
              <Button
                onClick={() => {
                  setResult(null);
                  setAnswers({});
                }}
              >
                Try again
              </Button>
            )}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          to={`/courses/${quiz.course_slug}`}
          className="text-sm text-slate-500 hover:text-brand-dark"
        >
          ← Back to course
        </Link>
        <div className="mt-2 flex items-center gap-2">
          <h1 className="text-2xl font-bold">{quiz.title}</h1>
          {quiz.is_final && <Badge tone="amber">Final Exam</Badge>}
        </div>
        <p className="text-sm text-slate-500">
          Pass mark {quiz.passing_score}% ·{" "}
          {quiz.max_attempts == null
            ? "Unlimited attempts"
            : `Attempt ${usedAttempts + 1} of ${quiz.max_attempts}`}
        </p>
      </div>

      {outOfAttempts ? (
        <Card className="p-8 text-center text-slate-500">
          You have used all {quiz.max_attempts} attempts for this quiz.
        </Card>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit.mutate();
          }}
          className="space-y-5"
        >
          {quiz.questions.map((q, idx) => {
            const multi = q.question_type === "multi";
            return (
              <Card key={q.id} className="space-y-3 p-6">
                <p className="font-medium">
                  {idx + 1}. {q.text}{" "}
                  {multi && (
                    <span className="text-xs text-slate-400">
                      (select all that apply)
                    </span>
                  )}
                </p>
                <div className="space-y-2">
                  {q.choices.map((c) => {
                    const checked = (answers[q.id] ?? []).includes(
                      c.id,
                    );
                    return (
                      <label
                        key={c.id}
                        className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition ${
                          checked
                            ? "border-brand bg-sky-50"
                            : "border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type={multi ? "checkbox" : "radio"}
                          name={`q-${q.id}`}
                          checked={checked}
                          onChange={() =>
                            toggle(q.id, c.id, multi)
                          }
                        />
                        {c.text}
                      </label>
                    );
                  })}
                </div>
              </Card>
            );
          })}

          {submit.isError && (
            <p className="text-sm text-red-600">
              {apiError(submit.error)}
            </p>
          )}
          <Button
            type="submit"
            disabled={submit.isPending}
            className="w-full"
          >
            {submit.isPending ? "Submitting…" : "Submit quiz"}
          </Button>
        </form>
      )}
    </div>
  );
}
