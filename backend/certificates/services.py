"""Certificate issuing + PDF rendering (reportlab, pure-Python)."""

import io

from django.core.files.base import ContentFile
from django.utils import timezone
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import landscape, A4
from reportlab.pdfgen import canvas

from .models import Certificate


def _render_pdf(student_name, course_title, serial, issued_at):
    buffer = io.BytesIO()
    width, height = landscape(A4)
    c = canvas.Canvas(buffer, pagesize=landscape(A4))

    # Background + border
    c.setFillColor(HexColor("#0f172a"))
    c.rect(0, 0, width, height, fill=1, stroke=0)
    c.setStrokeColor(HexColor("#38bdf8"))
    c.setLineWidth(4)
    c.rect(28, 28, width - 56, height - 56, fill=0, stroke=1)

    c.setFillColor(HexColor("#38bdf8"))
    c.setFont("Helvetica-Bold", 40)
    c.drawCentredString(width / 2, height - 130, "Certificate of Completion")

    c.setFillColor(HexColor("#e2e8f0"))
    c.setFont("Helvetica", 18)
    c.drawCentredString(width / 2, height - 195, "This is proudly presented to")

    c.setFillColor(HexColor("#ffffff"))
    c.setFont("Helvetica-Bold", 34)
    c.drawCentredString(width / 2, height - 255, student_name)

    c.setFillColor(HexColor("#e2e8f0"))
    c.setFont("Helvetica", 18)
    c.drawCentredString(
        width / 2, height - 305, "for successfully completing the course"
    )

    c.setFillColor(HexColor("#38bdf8"))
    c.setFont("Helvetica-Bold", 24)
    c.drawCentredString(width / 2, height - 350, course_title)

    c.setFillColor(HexColor("#94a3b8"))
    c.setFont("Helvetica", 13)
    c.drawCentredString(
        width / 2,
        70,
        f"Issued on {issued_at:%B %d, %Y}   •   Serial {serial}",
    )

    c.showPage()
    c.save()
    buffer.seek(0)
    return buffer.read()


def issue_certificate(student, course):
    """Idempotently create the certificate + PDF for a student/course."""
    certificate, _created = Certificate.objects.get_or_create(
        student=student, course=course
    )
    if not certificate.pdf:
        name = student.full_name or student.email
        pdf_bytes = _render_pdf(
            student_name=name,
            course_title=course.title,
            serial=str(certificate.serial),
            issued_at=certificate.issued_at or timezone.now(),
        )
        certificate.pdf.save(
            f"certificate-{certificate.serial}.pdf",
            ContentFile(pdf_bytes),
            save=True,
        )
    return certificate
