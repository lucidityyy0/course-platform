from django.http import FileResponse, Http404
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import filters, generics, permissions, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsInstructor, IsStudent

from .models import Category, Course, Enrollment, Lesson, LessonProgress
from .serializers import (
    CategorySerializer,
    CourseDetailSerializer,
    CourseListSerializer,
    CourseWriteSerializer,
    EnrollmentSerializer,
    LessonWriteSerializer,
)


class CategoryListView(generics.ListAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None


class PublicCourseListView(generics.ListCreateAPIView):
    """GET: public catalog (published). POST: instructor creates a course."""

    filter_backends = [filters.SearchFilter]
    search_fields = ["title", "description"]

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsInstructor()]
        return [permissions.AllowAny()]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return CourseWriteSerializer
        return CourseListSerializer

    def get_queryset(self):
        qs = (
            Course.objects.filter(status=Course.Status.PUBLISHED)
            .select_related("category", "instructor")
            .prefetch_related("lessons")
        )
        category = self.request.query_params.get("category")
        if category:
            qs = qs.filter(category__slug=category)
        return qs

    def perform_create(self, serializer):
        serializer.save(instructor=self.request.user)


class InstructorCourseListView(generics.ListAPIView):
    serializer_class = CourseListSerializer
    permission_classes = [IsInstructor]
    pagination_class = None

    def get_queryset(self):
        return (
            Course.objects.filter(instructor=self.request.user)
            .select_related("category")
            .prefetch_related("lessons")
        )


class CourseDetailView(generics.RetrieveUpdateDestroyAPIView):
    lookup_field = "slug"
    queryset = Course.objects.select_related(
        "category", "instructor"
    ).prefetch_related("lessons", "quizzes")

    def get_serializer_class(self):
        if self.request.method in ("PATCH", "PUT"):
            return CourseWriteSerializer
        return CourseDetailSerializer

    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.AllowAny()]
        return [IsInstructor()]

    def get_object(self):
        obj = get_object_or_404(self.get_queryset(), slug=self.kwargs["slug"])
        if self.request.method != "GET" and obj.instructor != self.request.user:
            raise PermissionDenied("You do not own this course.")
        # Hide unpublished courses from non-owners on GET.
        if (
            self.request.method == "GET"
            and not obj.is_published
            and obj.instructor_id != getattr(self.request.user, "id", None)
        ):
            raise Http404
        return obj


class CourseLessonsView(generics.CreateAPIView):
    serializer_class = LessonWriteSerializer
    permission_classes = [IsInstructor]

    def get_course(self):
        course = get_object_or_404(Course, slug=self.kwargs["slug"])
        if course.instructor != self.request.user:
            raise PermissionDenied("You do not own this course.")
        return course

    def perform_create(self, serializer):
        serializer.save(course=self.get_course())


class LessonDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = LessonWriteSerializer
    queryset = Lesson.objects.select_related("course", "course__instructor")

    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.IsAuthenticated()]
        return [IsInstructor()]

    def get_object(self):
        lesson = super().get_object()
        if (
            self.request.method != "GET"
            and lesson.course.instructor != self.request.user
        ):
            raise PermissionDenied("You do not own this lesson.")
        return lesson


def _can_access_course_content(user, course):
    if not user or not user.is_authenticated:
        return False
    if course.instructor_id == user.id:
        return True
    return Enrollment.objects.filter(student=user, course=course).exists()


class LessonPdfView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        lesson = get_object_or_404(
            Lesson.objects.select_related("course"), pk=pk
        )
        if not _can_access_course_content(request.user, lesson.course):
            raise PermissionDenied("Enroll in this course to view lessons.")
        if not lesson.pdf:
            raise Http404("No PDF attached.")
        return FileResponse(
            lesson.pdf.open("rb"),
            content_type="application/pdf",
            filename=f"{lesson.title}.pdf",
        )


class EnrollView(APIView):
    permission_classes = [IsStudent]

    def post(self, request, slug):
        course = get_object_or_404(
            Course, slug=slug, status=Course.Status.PUBLISHED
        )
        enrollment, created = Enrollment.objects.get_or_create(
            student=request.user, course=course
        )
        return Response(
            EnrollmentSerializer(enrollment, context={"request": request}).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class EnrollmentListView(generics.ListAPIView):
    serializer_class = EnrollmentSerializer
    permission_classes = [IsStudent]
    pagination_class = None

    def get_queryset(self):
        return (
            Enrollment.objects.filter(student=self.request.user)
            .select_related("course", "course__category")
            .prefetch_related("course__lessons", "lesson_progress")
        )


class LessonCompleteView(APIView):
    permission_classes = [IsStudent]

    def post(self, request, pk):
        lesson = get_object_or_404(
            Lesson.objects.select_related("course"), pk=pk
        )
        try:
            enrollment = Enrollment.objects.get(
                student=request.user, course=lesson.course
            )
        except Enrollment.DoesNotExist:
            raise ValidationError("You are not enrolled in this course.")

        progress, _ = LessonProgress.objects.get_or_create(
            enrollment=enrollment, lesson=lesson
        )
        if not progress.viewed:
            progress.viewed = True
            progress.viewed_at = timezone.now()
            progress.save()
        return Response({"detail": "Lesson marked complete."})
