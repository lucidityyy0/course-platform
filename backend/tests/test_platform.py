"""End-to-end-ish tests: grading, permission gates, attempt limits, certs."""

import io

import pytest
from django.core.files.base import ContentFile
from reportlab.pdfgen import canvas
from rest_framework.test import APIClient

from accounts.models import User
from certificates.models import Certificate
from courses.models import Course, Enrollment, Lesson
from quizzes.models import Choice, Question, Quiz
from quizzes.serializers import grade_attempt


def tiny_pdf():
    buf = io.BytesIO()
    c = canvas.Canvas(buf)
    c.drawString(72, 800, "x")
    c.showPage()
    c.save()
    buf.seek(0)
    return ContentFile(buf.read(), name="l.pdf")


@pytest.fixture
def instructor(db):
    return User.objects.create_user(
        email="i@t.com", password="pw", full_name="Ins", role=User.Role.INSTRUCTOR
    )


@pytest.fixture
def student(db):
    return User.objects.create_user(
        email="s@t.com", password="pw", full_name="Stu", role=User.Role.STUDENT
    )


@pytest.fixture
def course(instructor):
    return Course.objects.create(
        instructor=instructor,
        title="C1",
        description="d",
        status=Course.Status.PUBLISHED,
    )


@pytest.fixture
def lesson(course):
    return Lesson.objects.create(course=course, title="L1", order=1, pdf=tiny_pdf())


def auth(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


# ---------- grading logic ----------


def build_quiz(course, lesson=None, passing=60, max_attempts=None):
    quiz = Quiz.objects.create(
        course=course,
        lesson=lesson,
        title="Q",
        passing_score=passing,
        max_attempts=max_attempts,
    )
    q1 = Question.objects.create(
        quiz=quiz, text="single", question_type=Question.Type.SINGLE, order=1
    )
    a = Choice.objects.create(question=q1, text="a", is_correct=True)
    Choice.objects.create(question=q1, text="b", is_correct=False)

    q2 = Question.objects.create(
        quiz=quiz, text="multi", question_type=Question.Type.MULTI, order=2
    )
    m1 = Choice.objects.create(question=q2, text="m1", is_correct=True)
    m2 = Choice.objects.create(question=q2, text="m2", is_correct=True)
    Choice.objects.create(question=q2, text="m3", is_correct=False)
    return quiz, q1, q2, a, m1, m2


@pytest.mark.django_db
def test_grading_all_correct(course, student):
    quiz, q1, q2, a, m1, m2 = build_quiz(course)
    payload = [
        {"question": q1.id, "selected_choices": [a.id]},
        {"question": q2.id, "selected_choices": [m1.id, m2.id]},
    ]
    _, detail = grade_attempt(quiz, payload, student)
    assert detail["score"] == 100
    assert detail["passed"] is True


@pytest.mark.django_db
def test_grading_multi_partial_is_wrong(course, student):
    quiz, q1, q2, a, m1, m2 = build_quiz(course)
    payload = [
        {"question": q1.id, "selected_choices": [a.id]},
        {"question": q2.id, "selected_choices": [m1.id]},  # missing m2
    ]
    _, detail = grade_attempt(quiz, payload, student)
    assert detail["correct"] == 1
    assert detail["score"] == 50


# ---------- permission gates ----------


@pytest.mark.django_db
def test_lesson_pdf_blocked_for_unenrolled(student, lesson):
    res = auth(student).get(f"/api/lessons/{lesson.id}/pdf/")
    assert res.status_code == 403


@pytest.mark.django_db
def test_lesson_pdf_allowed_after_enroll(student, course, lesson):
    Enrollment.objects.create(student=student, course=course)
    res = auth(student).get(f"/api/lessons/{lesson.id}/pdf/")
    assert res.status_code == 200


@pytest.mark.django_db
def test_student_cannot_create_course(student):
    res = auth(student).post("/api/courses/", {"title": "Hack"})
    assert res.status_code == 403


@pytest.mark.django_db
def test_draft_course_hidden_from_catalog(instructor, student):
    Course.objects.create(
        instructor=instructor, title="Draft", status=Course.Status.DRAFT
    )
    res = auth(student).get("/api/courses/")
    assert res.status_code == 200
    assert res.data["count"] == 0


# ---------- attempt limits + certificate ----------


@pytest.mark.django_db
def test_attempt_limit_enforced(course, student):
    quiz, q1, q2, a, m1, m2 = build_quiz(
        course, passing=99, max_attempts=2
    )
    Enrollment.objects.create(student=student, course=course)
    client = auth(student)
    wrong = {
        "answers": [
            {"question": q1.id, "selected_choices": []},
            {"question": q2.id, "selected_choices": []},
        ]
    }
    assert client.post(f"/api/quizzes/{quiz.id}/submit/", wrong, format="json").status_code == 201
    assert client.post(f"/api/quizzes/{quiz.id}/submit/", wrong, format="json").status_code == 201
    blocked = client.post(f"/api/quizzes/{quiz.id}/submit/", wrong, format="json")
    assert blocked.status_code == 400


@pytest.mark.django_db
def test_final_quiz_pass_issues_certificate(course, student):
    quiz, q1, q2, a, m1, m2 = build_quiz(
        course, lesson=None, passing=60, max_attempts=None
    )
    enrollment = Enrollment.objects.create(student=student, course=course)
    client = auth(student)
    good = {
        "answers": [
            {"question": q1.id, "selected_choices": [a.id]},
            {"question": q2.id, "selected_choices": [m1.id, m2.id]},
        ]
    }
    res = client.post(f"/api/quizzes/{quiz.id}/submit/", good, format="json")
    assert res.status_code == 201
    assert res.data["passed"] is True
    assert res.data["certificate_id"] is not None
    enrollment.refresh_from_db()
    assert enrollment.completed is True
    cert = Certificate.objects.get(student=student, course=course)
    assert cert.pdf
