"""Seed demo data: categories, users, a published sample course.

Run with:  python seed.py
Idempotent — safe to run multiple times.
"""

import io
import os

import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from django.core.files.base import ContentFile  # noqa: E402
from reportlab.lib.pagesizes import A4  # noqa: E402
from reportlab.pdfgen import canvas  # noqa: E402

from accounts.models import User  # noqa: E402
from courses.models import Category, Course, Lesson  # noqa: E402
from quizzes.models import Choice, Question, Quiz  # noqa: E402


def make_pdf(title, body):
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    c.setFont("Helvetica-Bold", 22)
    c.drawString(72, 760, title)
    c.setFont("Helvetica", 13)
    y = 710
    for line in body:
        c.drawString(72, y, line)
        y -= 24
    c.showPage()
    c.save()
    buf.seek(0)
    return ContentFile(buf.read(), name=f"{title}.pdf")


def get_or_create_user(email, full_name, role, password="password123"):
    user, created = User.objects.get_or_create(
        email=email,
        defaults={"username": email, "full_name": full_name, "role": role},
    )
    if created:
        user.set_password(password)
        user.save()
        print(f"  + user {email} / {password}")
    return user


def run():
    print("Seeding demo data...")

    cats = {}
    for name in ["Programming", "Data Science", "Design", "Business"]:
        cat, _ = Category.objects.get_or_create(name=name)
        cats[name] = cat
    print(f"  categories: {', '.join(cats)}")

    instructor = get_or_create_user(
        "instructor@demo.com", "Dana Instructor", User.Role.INSTRUCTOR
    )
    get_or_create_user("student@demo.com", "Sam Student", User.Role.STUDENT)

    if Course.objects.filter(slug="python-fundamentals").exists():
        print("  sample course already exists — skipping content creation")
        print("Done.")
        return

    course = Course.objects.create(
        instructor=instructor,
        title="Python Fundamentals",
        description=(
            "Learn Python from scratch: variables, control flow, functions, "
            "and data structures. Ends with a graded final exam and a "
            "downloadable certificate."
        ),
        category=cats["Programming"],
        status=Course.Status.PUBLISHED,
    )

    lessons_data = [
        (
            "1. Variables & Types",
            ["Python variables are dynamically typed.", "int, float, str, bool."],
        ),
        (
            "2. Control Flow",
            ["if / elif / else.", "for and while loops."],
        ),
        (
            "3. Functions",
            ["def keyword.", "Arguments, return values, scope."],
        ),
    ]
    lessons = []
    for i, (title, body) in enumerate(lessons_data, start=1):
        lesson = Lesson.objects.create(
            course=course,
            title=title,
            order=i,
            pdf=make_pdf(title, body),
        )
        lessons.append(lesson)

    # Practice quiz on lesson 1
    pq = Quiz.objects.create(
        course=course,
        lesson=lessons[0],
        title="Practice: Variables",
        passing_score=50,
        max_attempts=None,
    )
    q1 = Question.objects.create(
        quiz=pq,
        text="Which keyword defines a function in Python?",
        question_type=Question.Type.SINGLE,
        order=1,
    )
    Choice.objects.create(question=q1, text="func", is_correct=False)
    Choice.objects.create(question=q1, text="def", is_correct=True)
    Choice.objects.create(question=q1, text="function", is_correct=False)

    q2 = Question.objects.create(
        quiz=pq,
        text="Python is dynamically typed.",
        question_type=Question.Type.TRUEFALSE,
        order=2,
    )
    Choice.objects.create(question=q2, text="True", is_correct=True)
    Choice.objects.create(question=q2, text="False", is_correct=False)

    # Final course quiz (certificate gate)
    fq = Quiz.objects.create(
        course=course,
        lesson=None,
        title="Final Exam: Python Fundamentals",
        passing_score=60,
        max_attempts=3,
    )
    fq1 = Question.objects.create(
        quiz=fq,
        text="Select all valid Python loop keywords.",
        question_type=Question.Type.MULTI,
        order=1,
    )
    Choice.objects.create(question=fq1, text="for", is_correct=True)
    Choice.objects.create(question=fq1, text="while", is_correct=True)
    Choice.objects.create(question=fq1, text="loop", is_correct=False)
    Choice.objects.create(question=fq1, text="repeat", is_correct=False)

    fq2 = Question.objects.create(
        quiz=fq,
        text="Which type stores text?",
        question_type=Question.Type.SINGLE,
        order=2,
    )
    Choice.objects.create(question=fq2, text="int", is_correct=False)
    Choice.objects.create(question=fq2, text="str", is_correct=True)
    Choice.objects.create(question=fq2, text="bool", is_correct=False)

    print(f"  + course '{course.title}' ({course.lessons.count()} lessons)")
    print("Done.")


if __name__ == "__main__":
    run()
