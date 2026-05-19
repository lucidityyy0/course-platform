from django.urls import path

from . import views

urlpatterns = [
    path("certificates/", views.CertificateListView.as_view()),
    path(
        "certificates/<int:pk>/download/",
        views.CertificateDownloadView.as_view(),
    ),
]
