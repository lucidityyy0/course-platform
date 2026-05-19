from django.contrib import admin

from .models import Category, Course, Enrollment, Lesson, LessonProgress


class LessonInline(admin.TabularInline):
    model = Lesson
    extra = 0


@admin.register(Course)
class CourseAdmin(admin.ModelAdmin):
    list_display = ("title", "instructor", "category", "status", "created_at")
    list_filter = ("status", "category")
    search_fields = ("title",)
    inlines = [LessonInline]


admin.site.register(Category)
admin.site.register(Lesson)
admin.site.register(Enrollment)
admin.site.register(LessonProgress)
