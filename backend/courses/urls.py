from django.urls import path

from . import views

urlpatterns = [
    path("categories/", views.CategoryListView.as_view()),
    path("courses/", views.PublicCourseListView.as_view()),
    path(
        "instructor/courses/",
        views.InstructorCourseListView.as_view(),
    ),
    path("courses/<slug:slug>/", views.CourseDetailView.as_view()),
    path(
        "courses/<slug:slug>/lessons/",
        views.CourseLessonsView.as_view(),
    ),
    path("courses/<slug:slug>/enroll/", views.EnrollView.as_view()),
    path("lessons/<int:pk>/", views.LessonDetailView.as_view()),
    path("lessons/<int:pk>/pdf/", views.LessonPdfView.as_view()),
    path("lessons/<int:pk>/complete/", views.LessonCompleteView.as_view()),
    path("enrollments/", views.EnrollmentListView.as_view()),
]
