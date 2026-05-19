from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsInstructor, IsStudent
from certificates.services import issue_certificate
from courses.models import Course, Enrollment, Lesson

from .models import Quiz
from .serializers import (
    QuizAttemptSerializer,
    QuizPublicSerializer,
    QuizWriteSerializer,
    SubmitQuizSerializer,
    grade_attempt,
)


class _InstructorQuizManageMixin(APIView):
    """Shared GET/PUT for instructor-managed quizzes (final or practice)."""

    permission_classes = [IsInstructor]

    def get_quiz_context(self):
        raise NotImplementedError

    def get(self, request, *args, **kwargs):
        quiz, _course = self.get_quiz_context()
        if quiz is None:
            return Response({"detail": "No quiz yet."}, status=404)
        return Response(QuizWriteSerializer(quiz).data)

    def put(self, request, *args, **kwargs):
        quiz, course = self.get_quiz_context()
        if course.instructor != request.user:
            raise PermissionDenied("You do not own this course.")
        if quiz is None:
            serializer = QuizWriteSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            quiz = serializer.save(**self.create_kwargs(course))
        else:
            serializer = QuizWriteSerializer(
                quiz, data=request.data, partial=False
            )
            serializer.is_valid(raise_exception=True)
            quiz = serializer.save()
        return Response(QuizWriteSerializer(quiz).data, status=status.HTTP_200_OK)


class FinalQuizManageView(_InstructorQuizManageMixin):
    def get_quiz_context(self):
        course = get_object_or_404(Course, slug=self.kwargs["slug"])
        quiz = course.quizzes.filter(lesson__isnull=True).first()
        return quiz, course

    def create_kwargs(self, course):
        return {"course": course, "lesson": None}


class LessonQuizManageView(_InstructorQuizManageMixin):
    def get_quiz_context(self):
        lesson = get_object_or_404(
            Lesson.objects.select_related("course"), pk=self.kwargs["pk"]
        )
        self._lesson = lesson
        quiz = getattr(lesson, "quiz", None)
        return quiz, lesson.course

    def create_kwargs(self, course):
        return {"course": course, "lesson": self._lesson}


def _enrolled_or_owner(user, course):
    if course.instructor_id == user.id:
        return True
    return Enrollment.objects.filter(student=user, course=course).exists()


class QuizDetailView(APIView):
    """Student fetch — correctness never serialized."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        quiz = get_object_or_404(
            Quiz.objects.select_related("course").prefetch_related(
                "questions__choices"
            ),
            pk=pk,
        )
        if not _enrolled_or_owner(request.user, quiz.course):
            raise PermissionDenied("Enroll in this course to take quizzes.")
        return Response(QuizPublicSerializer(quiz).data)


class QuizSubmitView(APIView):
    permission_classes = [IsStudent]

    def post(self, request, pk):
        quiz = get_object_or_404(
            Quiz.objects.select_related("course"), pk=pk
        )
        try:
            enrollment = Enrollment.objects.get(
                student=request.user, course=quiz.course
            )
        except Enrollment.DoesNotExist:
            raise PermissionDenied("Enroll in this course to take quizzes.")

        attempts = quiz.attempts.filter(student=request.user)
        already_passed = attempts.filter(passed=True).exists()
        if (
            quiz.max_attempts is not None
            and attempts.count() >= quiz.max_attempts
            and not already_passed
        ):
            raise ValidationError(
                f"You have used all {quiz.max_attempts} attempts."
            )

        serializer = SubmitQuizSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        attempt, detail = grade_attempt(
            quiz, serializer.validated_data["answers"], request.user
        )

        certificate_id = None
        if quiz.is_final and detail["passed"]:
            if not enrollment.completed:
                enrollment.completed = True
                enrollment.completed_at = timezone.now()
                enrollment.save(update_fields=["completed", "completed_at"])
            cert = issue_certificate(request.user, quiz.course)
            certificate_id = cert.id

        detail["certificate_id"] = certificate_id
        detail["attempt"] = QuizAttemptSerializer(attempt).data
        return Response(detail, status=status.HTTP_201_CREATED)


class QuizAttemptsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        quiz = get_object_or_404(Quiz, pk=pk)
        attempts = quiz.attempts.filter(student=request.user)
        return Response(QuizAttemptSerializer(attempts, many=True).data)
