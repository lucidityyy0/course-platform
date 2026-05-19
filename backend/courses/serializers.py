from rest_framework import serializers

from .models import Category, Course, Enrollment, Lesson, LessonProgress


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "slug"]


class LessonSerializer(serializers.ModelSerializer):
    has_quiz = serializers.SerializerMethodField()
    quiz_id = serializers.SerializerMethodField()

    class Meta:
        model = Lesson
        fields = ["id", "title", "order", "has_quiz", "quiz_id", "created_at"]

    def get_has_quiz(self, obj):
        return hasattr(obj, "quiz")

    def get_quiz_id(self, obj):
        quiz = getattr(obj, "quiz", None)
        return quiz.id if quiz else None


class CourseListSerializer(serializers.ModelSerializer):
    instructor_name = serializers.SerializerMethodField()
    category = CategorySerializer(read_only=True)
    lesson_count = serializers.IntegerField(
        source="lessons.count", read_only=True
    )

    class Meta:
        model = Course
        fields = [
            "id",
            "title",
            "slug",
            "description",
            "category",
            "thumbnail",
            "status",
            "instructor_name",
            "lesson_count",
            "created_at",
        ]

    def get_instructor_name(self, obj):
        return obj.instructor.full_name or obj.instructor.email


class CourseDetailSerializer(CourseListSerializer):
    lessons = LessonSerializer(many=True, read_only=True)
    has_final_quiz = serializers.SerializerMethodField()
    final_quiz_id = serializers.SerializerMethodField()
    is_enrolled = serializers.SerializerMethodField()
    is_owner = serializers.SerializerMethodField()

    class Meta(CourseListSerializer.Meta):
        fields = CourseListSerializer.Meta.fields + [
            "lessons",
            "has_final_quiz",
            "final_quiz_id",
            "is_enrolled",
            "is_owner",
        ]

    def _final_quiz(self, obj):
        return obj.quizzes.filter(lesson__isnull=True).first()

    def get_has_final_quiz(self, obj):
        return self._final_quiz(obj) is not None

    def get_final_quiz_id(self, obj):
        q = self._final_quiz(obj)
        return q.id if q else None

    def _user(self):
        request = self.context.get("request")
        return getattr(request, "user", None)

    def get_is_enrolled(self, obj):
        user = self._user()
        if not user or not user.is_authenticated:
            return False
        return Enrollment.objects.filter(student=user, course=obj).exists()

    def get_is_owner(self, obj):
        user = self._user()
        return bool(user and user.is_authenticated and obj.instructor_id == user.id)


class CourseWriteSerializer(serializers.ModelSerializer):
    category_id = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(),
        source="category",
        required=False,
        allow_null=True,
    )

    class Meta:
        model = Course
        fields = [
            "id",
            "title",
            "slug",
            "description",
            "category_id",
            "thumbnail",
            "status",
        ]
        read_only_fields = ["slug"]


class LessonWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Lesson
        fields = ["id", "title", "order", "pdf", "created_at"]


class LessonProgressSerializer(serializers.ModelSerializer):
    lesson_id = serializers.IntegerField(source="lesson.id")

    class Meta:
        model = LessonProgress
        fields = ["lesson_id", "viewed", "viewed_at"]


class EnrollmentSerializer(serializers.ModelSerializer):
    course = CourseListSerializer(read_only=True)
    progress = serializers.SerializerMethodField()

    class Meta:
        model = Enrollment
        fields = [
            "id",
            "course",
            "enrolled_at",
            "completed",
            "completed_at",
            "progress",
        ]

    def get_progress(self, obj):
        total = obj.course.lessons.count()
        viewed = obj.lesson_progress.filter(viewed=True).count()
        percent = round(viewed / total * 100) if total else 0
        return {"total": total, "viewed": viewed, "percent": percent}
