from django.urls import path

from . import views

urlpatterns = [
    path(
        "courses/<slug:slug>/final-quiz/",
        views.FinalQuizManageView.as_view(),
    ),
    path(
        "lessons/<int:pk>/quiz/",
        views.LessonQuizManageView.as_view(),
    ),
    path("quizzes/<int:pk>/", views.QuizDetailView.as_view()),
    path("quizzes/<int:pk>/submit/", views.QuizSubmitView.as_view()),
    path("quizzes/<int:pk>/attempts/", views.QuizAttemptsView.as_view()),
]
