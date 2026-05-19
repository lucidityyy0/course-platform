from django.db import transaction
from rest_framework import serializers

from .models import Answer, Choice, Question, Quiz, QuizAttempt


# ---------- Student-facing (no correctness leaked) ----------


class ChoicePublicSerializer(serializers.ModelSerializer):
    class Meta:
        model = Choice
        fields = ["id", "text"]


class QuestionPublicSerializer(serializers.ModelSerializer):
    choices = ChoicePublicSerializer(many=True, read_only=True)

    class Meta:
        model = Question
        fields = ["id", "text", "question_type", "order", "choices"]


class QuizPublicSerializer(serializers.ModelSerializer):
    questions = QuestionPublicSerializer(many=True, read_only=True)
    is_final = serializers.BooleanField(read_only=True)
    course_slug = serializers.CharField(source="course.slug", read_only=True)

    class Meta:
        model = Quiz
        fields = [
            "id",
            "title",
            "passing_score",
            "max_attempts",
            "is_final",
            "course_slug",
            "questions",
        ]


# ---------- Instructor-facing (full read/write w/ nested) ----------


class ChoiceWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Choice
        fields = ["id", "text", "is_correct"]
        extra_kwargs = {"id": {"read_only": True}}


class QuestionWriteSerializer(serializers.ModelSerializer):
    choices = ChoiceWriteSerializer(many=True)

    class Meta:
        model = Question
        fields = ["id", "text", "question_type", "order", "choices"]
        extra_kwargs = {"id": {"read_only": True}}


class QuizWriteSerializer(serializers.ModelSerializer):
    questions = QuestionWriteSerializer(many=True)

    class Meta:
        model = Quiz
        fields = [
            "id",
            "title",
            "passing_score",
            "max_attempts",
            "questions",
        ]
        extra_kwargs = {"id": {"read_only": True}}

    def _write_nested(self, quiz, questions_data):
        quiz.questions.all().delete()
        for q in questions_data:
            choices = q.pop("choices", [])
            question = Question.objects.create(quiz=quiz, **q)
            Choice.objects.bulk_create(
                [Choice(question=question, **c) for c in choices]
            )

    @transaction.atomic
    def create(self, validated_data):
        questions_data = validated_data.pop("questions", [])
        quiz = Quiz.objects.create(**validated_data)
        self._write_nested(quiz, questions_data)
        return quiz

    @transaction.atomic
    def update(self, instance, validated_data):
        questions_data = validated_data.pop("questions", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if questions_data is not None:
            self._write_nested(instance, questions_data)
        return instance


# ---------- Attempts ----------


class QuizAttemptSerializer(serializers.ModelSerializer):
    class Meta:
        model = QuizAttempt
        fields = [
            "id",
            "score",
            "passed",
            "attempt_number",
            "started_at",
            "submitted_at",
        ]


class SubmitAnswerSerializer(serializers.Serializer):
    question = serializers.IntegerField()
    selected_choices = serializers.ListField(
        child=serializers.IntegerField(), allow_empty=True
    )


class SubmitQuizSerializer(serializers.Serializer):
    answers = SubmitAnswerSerializer(many=True)


def grade_attempt(quiz, answers_payload, student):
    """Grade a submission. Returns (attempt, detail_dict)."""
    questions = list(quiz.questions.prefetch_related("choices"))
    answers_by_q = {a["question"]: set(a["selected_choices"]) for a in answers_payload}

    correct_count = 0
    for question in questions:
        correct_ids = {
            c.id for c in question.choices.all() if c.is_correct
        }
        selected_ids = answers_by_q.get(question.id, set())
        if question.question_type == Question.Type.MULTI:
            if selected_ids == correct_ids and correct_ids:
                correct_count += 1
        else:  # single / truefalse: exactly one correct choice
            if selected_ids == correct_ids and len(selected_ids) == 1:
                correct_count += 1

    total = len(questions)
    score = round(correct_count / total * 100) if total else 0
    passed = score >= quiz.passing_score

    prev = QuizAttempt.objects.filter(quiz=quiz, student=student).count()
    attempt = QuizAttempt.objects.create(
        student=student,
        quiz=quiz,
        score=score,
        passed=passed,
        attempt_number=prev + 1,
    )
    from django.utils import timezone

    attempt.submitted_at = timezone.now()
    attempt.save(update_fields=["submitted_at"])

    for question in questions:
        ans = Answer.objects.create(attempt=attempt, question=question)
        sel = answers_by_q.get(question.id, set())
        if sel:
            ans.selected_choices.set(
                Choice.objects.filter(question=question, id__in=sel)
            )

    return attempt, {
        "score": score,
        "passed": passed,
        "correct": correct_count,
        "total": total,
        "attempt_number": attempt.attempt_number,
    }
