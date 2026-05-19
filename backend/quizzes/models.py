from django.conf import settings
from django.db import models

from courses.models import Course, Lesson


class Quiz(models.Model):
    """A practice quiz (tied to a lesson) or the final course quiz."""

    course = models.ForeignKey(
        Course, on_delete=models.CASCADE, related_name="quizzes"
    )
    lesson = models.OneToOneField(
        Lesson,
        on_delete=models.CASCADE,
        related_name="quiz",
        null=True,
        blank=True,
    )
    title = models.CharField(max_length=200)
    passing_score = models.PositiveIntegerField(
        default=70, help_text="Minimum percentage required to pass."
    )
    max_attempts = models.PositiveIntegerField(
        null=True, blank=True, help_text="Null means unlimited attempts."
    )
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def is_final(self):
        return self.lesson_id is None

    def __str__(self):
        kind = "Final" if self.is_final else "Practice"
        return f"[{kind}] {self.title}"


class Question(models.Model):
    class Type(models.TextChoices):
        SINGLE = "single", "Single choice"
        MULTI = "multi", "Multiple select"
        TRUEFALSE = "truefalse", "True / False"

    quiz = models.ForeignKey(
        Quiz, on_delete=models.CASCADE, related_name="questions"
    )
    text = models.TextField()
    question_type = models.CharField(
        max_length=20, choices=Type.choices, default=Type.SINGLE
    )
    order = models.PositiveIntegerField(default=1)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return self.text[:60]


class Choice(models.Model):
    question = models.ForeignKey(
        Question, on_delete=models.CASCADE, related_name="choices"
    )
    text = models.CharField(max_length=300)
    is_correct = models.BooleanField(default=False)

    def __str__(self):
        return self.text


class QuizAttempt(models.Model):
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="quiz_attempts",
    )
    quiz = models.ForeignKey(
        Quiz, on_delete=models.CASCADE, related_name="attempts"
    )
    score = models.PositiveIntegerField(default=0)
    passed = models.BooleanField(default=False)
    attempt_number = models.PositiveIntegerField(default=1)
    started_at = models.DateTimeField(auto_now_add=True)
    submitted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-started_at"]

    def __str__(self):
        return f"{self.student.email} — {self.quiz.title} ({self.score}%)"


class Answer(models.Model):
    attempt = models.ForeignKey(
        QuizAttempt, on_delete=models.CASCADE, related_name="answers"
    )
    question = models.ForeignKey(Question, on_delete=models.CASCADE)
    selected_choices = models.ManyToManyField(Choice)
