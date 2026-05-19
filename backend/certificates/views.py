from django.http import FileResponse, Http404
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions
from rest_framework.views import APIView

from .models import Certificate
from .serializers import CertificateSerializer


class CertificateListView(generics.ListAPIView):
    serializer_class = CertificateSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return Certificate.objects.filter(
            student=self.request.user
        ).select_related("course")


class CertificateDownloadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        cert = get_object_or_404(
            Certificate, pk=pk, student=request.user
        )
        if not cert.pdf:
            raise Http404("Certificate PDF not generated.")
        return FileResponse(
            cert.pdf.open("rb"),
            content_type="application/pdf",
            filename=f"certificate-{cert.serial}.pdf",
        )
