import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, apiError } from "../../api/client";
import type { QuestionType } from "../../api/types";
import {
  Button,
  Card,
  Field,
  Input,
  Select,
  Spinner,
} from "../../components/ui";

interface DraftChoice {
  text: string;
  is_correct: boolean;
}
interface DraftQuestion {
  text: string;
  question_type: QuestionType;
  order: number;
  choices: DraftChoice[];
}
interface DraftQuiz {
  title: string;
  passing_score: number;
  max_attempts: number | null;
  questions: DraftQuestion[];
}

const emptyQuestion = (order: number): DraftQuestion => ({
  text: "",
  question_type: "single",
  order,
  choices: [
    { text: "", is_correct: true },
    { text: "", is_correct: false },
  ],
});

export function QuizBuilder() {
  const { slug, lessonId } = useParams<{
    slug?: string;
    lessonId?: string;
  }>();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const endpoint = lessonId
    ? `/api/lessons/${lessonId}/quiz/`
    : `/api/courses/${slug}/final-quiz/`;
  const isFinal = !lessonId;

  const { data, isLoading } = useQuery({
    queryKey: ["quiz-edit", endpoint],
    queryFn: async () => {
      try {
        return (await api.get<DraftQuiz>(endpoint)).data;
      } catch {
        return null;
      }
    },
  });

  const [quiz, setQuiz] = useState<DraftQuiz>({
    title: isFinal ? "Final Exam" : "Practice Quiz",
    passing_score: 70,
    max_attempts: null,
    questions: [emptyQuestion(1)],
  });

  useEffect(() => {
    if (data) setQuiz(data);
  }, [data]);

  const save = useMutation({
    mutationFn: async () => api.put(endpoint, quiz),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["quiz-edit", endpoint] });
      qc.invalidateQueries({ queryKey: ["course", slug] });
      if (slug) navigate(`/instructor/courses/${slug}`);
      else navigate(-1);
    },
  });

  if (isLoading) return <Spinner />;

  function patchQuestion(qi: number, patch: Partial<DraftQuestion>) {
    setQuiz((s) => {
      const questions = [...s.questions];
      questions[qi] = { ...questions[qi], ...patch };
      return { ...s, questions };
    });
  }

  function patchChoice(
    qi: number,
    ci: number,
    patch: Partial<DraftChoice>,
  ) {
    setQuiz((s) => {
      const questions = [...s.questions];
      const choices = [...questions[qi].choices];
      choices[ci] = { ...choices[ci], ...patch };
      // single/truefalse: only one correct
      if (
        patch.is_correct &&
        questions[qi].question_type !== "multi"
      ) {
        choices.forEach((c, i) => {
          if (i !== ci) c.is_correct = false;
        });
      }
      questions[qi] = { ...questions[qi], choices };
      return { ...s, questions };
    });
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link
        to={slug ? `/instructor/courses/${slug}` : "/instructor"}
        className="text-sm text-slate-500 hover:text-brand-dark"
      >
        ← Back
      </Link>
      <h1 className="text-2xl font-bold">
        {isFinal ? "Final Exam" : "Lesson Quiz"} builder
      </h1>

      <Card className="grid gap-4 p-6 sm:grid-cols-3">
        <div className="sm:col-span-3">
          <Field label="Quiz title">
            <Input
              value={quiz.title}
              onChange={(e) =>
                setQuiz({ ...quiz, title: e.target.value })
              }
            />
          </Field>
        </div>
        <Field label="Passing score (%)">
          <Input
            type="number"
            min={0}
            max={100}
            value={quiz.passing_score}
            onChange={(e) =>
              setQuiz({
                ...quiz,
                passing_score: Number(e.target.value),
              })
            }
          />
        </Field>
        <Field label="Max attempts (blank = ∞)">
          <Input
            type="number"
            min={1}
            value={quiz.max_attempts ?? ""}
            onChange={(e) =>
              setQuiz({
                ...quiz,
                max_attempts: e.target.value
                  ? Number(e.target.value)
                  : null,
              })
            }
          />
        </Field>
      </Card>

      {quiz.questions.map((q, qi) => (
        <Card key={qi} className="space-y-3 p-6">
          <div className="flex items-center justify-between">
            <span className="font-medium">Question {qi + 1}</span>
            {quiz.questions.length > 1 && (
              <button
                className="text-xs text-red-600"
                onClick={() =>
                  setQuiz((s) => ({
                    ...s,
                    questions: s.questions.filter(
                      (_, i) => i !== qi,
                    ),
                  }))
                }
              >
                Remove
              </button>
            )}
          </div>
          <Input
            placeholder="Question text"
            value={q.text}
            onChange={(e) =>
              patchQuestion(qi, { text: e.target.value })
            }
          />
          <Select
            value={q.question_type}
            onChange={(e) => {
              const t = e.target.value as QuestionType;
              patchQuestion(qi, {
                question_type: t,
                choices:
                  t === "truefalse"
                    ? [
                        { text: "True", is_correct: true },
                        { text: "False", is_correct: false },
                      ]
                    : q.choices,
              });
            }}
          >
            <option value="single">Single choice</option>
            <option value="multi">Multiple select</option>
            <option value="truefalse">True / False</option>
          </Select>

          <div className="space-y-2">
            {q.choices.map((c, ci) => (
              <div key={ci} className="flex items-center gap-2">
                <input
                  type={
                    q.question_type === "multi"
                      ? "checkbox"
                      : "radio"
                  }
                  name={`correct-${qi}`}
                  checked={c.is_correct}
                  onChange={(e) =>
                    patchChoice(qi, ci, {
                      is_correct: e.target.checked,
                    })
                  }
                />
                <Input
                  value={c.text}
                  disabled={q.question_type === "truefalse"}
                  placeholder={`Choice ${ci + 1}`}
                  onChange={(e) =>
                    patchChoice(qi, ci, { text: e.target.value })
                  }
                />
                {q.question_type !== "truefalse" &&
                  q.choices.length > 2 && (
                    <button
                      className="text-xs text-red-600"
                      onClick={() =>
                        patchQuestion(qi, {
                          choices: q.choices.filter(
                            (_, i) => i !== ci,
                          ),
                        })
                      }
                    >
                      ✕
                    </button>
                  )}
              </div>
            ))}
            {q.question_type !== "truefalse" && (
              <button
                className="text-xs font-medium text-brand-dark"
                onClick={() =>
                  patchQuestion(qi, {
                    choices: [
                      ...q.choices,
                      { text: "", is_correct: false },
                    ],
                  })
                }
              >
                + Add choice
              </button>
            )}
          </div>
        </Card>
      ))}

      <div className="flex flex-wrap gap-3">
        <Button
          variant="outline"
          onClick={() =>
            setQuiz((s) => ({
              ...s,
              questions: [
                ...s.questions,
                emptyQuestion(s.questions.length + 1),
              ],
            }))
          }
        >
          + Add question
        </Button>
        <Button
          onClick={() => save.mutate()}
          disabled={save.isPending}
        >
          {save.isPending ? "Saving…" : "Save quiz"}
        </Button>
      </div>
      {save.isError && (
        <p className="text-sm text-red-600">{apiError(save.error)}</p>
      )}
    </div>
  );
}
