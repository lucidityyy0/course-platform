"""
Seed the catalog with a demo instructor and 30 published tech courses,
each with lessons (generated PDFs), a generated gradient thumbnail, and a
final exam.

Idempotent: re-running skips courses that already exist. Pass --reset to
wipe the demo instructor's courses first and rebuild from scratch.

    python manage.py seed_courses
    python manage.py seed_courses --reset
"""

import io
import textwrap

from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils.text import slugify
from reportlab.lib.pagesizes import LETTER
from reportlab.pdfgen import canvas

from courses.models import Category, Course, Lesson
from quizzes.models import Choice, Question, Quiz

User = get_user_model()

DEMO_INSTRUCTOR = {
    "email": "instructor@demo.com",
    "password": "password123",
    "full_name": "Demo Instructor",
}

# (category, title, description, [lesson titles])
CATALOG = [
    (
        "Web Development",
        "Modern React from Scratch",
        "Build fast, component-driven interfaces with React, hooks, and a clean project structure.",
        ["JSX and components", "State and props", "Hooks in depth", "Data fetching", "Deploying your app"],
    ),
    (
        "Web Development",
        "TypeScript for JavaScript Developers",
        "Add static typing to your JavaScript and ship safer, more maintainable code.",
        ["Why types matter", "Basic and advanced types", "Generics", "Typing React", "Migrating a codebase"],
    ),
    (
        "Web Development",
        "Full-Stack with Next.js",
        "Server components, routing, and APIs in a single production-ready framework.",
        ["App router basics", "Server vs client", "Data and caching", "Auth patterns", "Going to production"],
    ),
    (
        "Web Development",
        "CSS Layouts with Flexbox and Grid",
        "Master responsive layouts using modern CSS without fighting the box model.",
        ["The box model", "Flexbox", "CSS Grid", "Responsive patterns"],
    ),
    (
        "Backend",
        "Django REST Framework Essentials",
        "Design clean, secure REST APIs with serializers, viewsets, and permissions.",
        ["Project setup", "Serializers", "Views and routers", "Auth and permissions", "Testing APIs"],
    ),
    (
        "Backend",
        "Building APIs with FastAPI",
        "High-performance Python APIs with async, validation, and automatic docs.",
        ["Path and query params", "Pydantic models", "Dependency injection", "Async endpoints"],
    ),
    (
        "Backend",
        "Node.js and Express Fundamentals",
        "Create scalable backend services with the Node runtime and Express.",
        ["The event loop", "Routing with Express", "Middleware", "Error handling", "REST best practices"],
    ),
    (
        "Backend",
        "Authentication and Authorization",
        "Sessions, JWTs, OAuth, and role-based access without the confusion.",
        ["Sessions vs tokens", "JWT in practice", "OAuth 2 flows", "RBAC design"],
    ),
    (
        "Databases",
        "SQL from Zero to Confident",
        "Query, join, and model relational data the right way.",
        ["SELECT basics", "Joins", "Aggregations", "Indexes", "Schema design"],
    ),
    (
        "Databases",
        "PostgreSQL for Developers",
        "Use Postgres features that most developers never touch.",
        ["Data types", "JSONB", "Window functions", "Performance tuning"],
    ),
    (
        "Databases",
        "Redis Caching Patterns",
        "Speed up applications with caching, queues, and rate limiting.",
        ["Key patterns", "Caching strategies", "Pub/sub", "Rate limiting"],
    ),
    (
        "Data Science",
        "Python for Data Analysis",
        "Wrangle and explore data with pandas and NumPy.",
        ["NumPy arrays", "pandas DataFrames", "Cleaning data", "Group and aggregate", "Plotting"],
    ),
    (
        "Data Science",
        "Data Visualization with Matplotlib",
        "Turn raw numbers into clear, persuasive charts.",
        ["Figure anatomy", "Common chart types", "Styling", "Telling a story"],
    ),
    (
        "Data Science",
        "Statistics for Machine Learning",
        "The probability and statistics you actually need for ML.",
        ["Distributions", "Hypothesis testing", "Regression", "Bias and variance"],
    ),
    (
        "Machine Learning",
        "Machine Learning Foundations",
        "Train, evaluate, and reason about models with scikit-learn.",
        ["The ML workflow", "Regression", "Classification", "Model evaluation", "Avoiding overfitting"],
    ),
    (
        "Machine Learning",
        "Deep Learning with PyTorch",
        "Build and train neural networks with a hands-on approach.",
        ["Tensors", "Autograd", "Building networks", "Training loops", "Saving models"],
    ),
    (
        "Machine Learning",
        "Practical Natural Language Processing",
        "Process and model text, from tokenization to transformers.",
        ["Text preprocessing", "Embeddings", "Sequence models", "Using transformers"],
    ),
    (
        "Machine Learning",
        "Building LLM-Powered Apps",
        "Design reliable applications around large language models.",
        ["Prompting", "Retrieval augmentation", "Tools and agents", "Evaluation"],
    ),
    (
        "DevOps",
        "Docker for Developers",
        "Containerize applications for consistent dev and production environments.",
        ["Images and containers", "Dockerfiles", "Volumes and networks", "Compose"],
    ),
    (
        "DevOps",
        "Kubernetes Fundamentals",
        "Deploy, scale, and operate containerized workloads with confidence.",
        ["Pods and deployments", "Services", "ConfigMaps and secrets", "Scaling", "Troubleshooting"],
    ),
    (
        "DevOps",
        "CI/CD with GitHub Actions",
        "Automate testing and deployment pipelines end to end.",
        ["Workflow syntax", "Build and test", "Secrets", "Deploy steps"],
    ),
    (
        "DevOps",
        "Infrastructure as Code with Terraform",
        "Provision cloud infrastructure declaratively and repeatably.",
        ["Providers and resources", "State", "Modules", "Workspaces"],
    ),
    (
        "Cloud",
        "AWS Cloud Practitioner Essentials",
        "Understand the core AWS services and the cloud mindset.",
        ["Global infrastructure", "Compute and storage", "Networking", "Security basics"],
    ),
    (
        "Cloud",
        "Serverless with AWS Lambda",
        "Build event-driven applications without managing servers.",
        ["Functions", "Triggers", "API Gateway", "Observability"],
    ),
    (
        "Mobile",
        "React Native in Practice",
        "Ship cross-platform mobile apps from a single codebase.",
        ["Components and styling", "Navigation", "Native modules", "Publishing"],
    ),
    (
        "Mobile",
        "Flutter for Beginners",
        "Create beautiful native apps with Dart and Flutter widgets.",
        ["Widgets", "Layouts", "State management", "Packages"],
    ),
    (
        "Programming",
        "Clean Code Principles",
        "Write code humans can read, change, and trust.",
        ["Naming", "Functions", "Comments and formatting", "Refactoring"],
    ),
    (
        "Programming",
        "Data Structures and Algorithms",
        "Solve problems efficiently and ace technical interviews.",
        ["Big-O", "Arrays and strings", "Hash maps", "Trees and graphs", "Dynamic programming"],
    ),
    (
        "Programming",
        "Git and GitHub Mastery",
        "Branching, rebasing, and collaboration workflows that scale.",
        ["Core concepts", "Branching", "Rebase vs merge", "Pull requests"],
    ),
    (
        "Security",
        "Web Security Fundamentals",
        "Defend applications against the most common real-world attacks.",
        ["The OWASP Top 10", "XSS and CSRF", "SQL injection", "Secure auth"],
    ),
]

LESSON_BODY = (
    "This lesson walks through the key ideas with concrete, hands-on "
    "examples. Work through each section at your own pace, try the "
    "exercises, and revisit anything that is not yet clear before moving "
    "on. The goal is understanding you can apply, not memorization."
)

def make_lesson_pdf(course_title: str, lesson_title: str) -> ContentFile:
    """Generate a simple, valid PDF for a lesson."""
    buf = io.BytesIO()
    pdf = canvas.Canvas(buf, pagesize=LETTER)
    width, height = LETTER

    pdf.setFont("Helvetica-Bold", 22)
    pdf.drawString(72, height - 90, lesson_title)
    pdf.setFont("Helvetica", 12)
    pdf.setFillColorRGB(0.4, 0.4, 0.4)
    pdf.drawString(72, height - 115, course_title)
    pdf.setFillColorRGB(0, 0, 0)

    y = height - 160
    pdf.setFont("Helvetica", 12)
    for paragraph in (LESSON_BODY, LESSON_BODY):
        for line in textwrap.wrap(paragraph, 90):
            pdf.drawString(72, y, line)
            y -= 18
        y -= 12

    pdf.setFont("Helvetica-Oblique", 10)
    pdf.setFillColorRGB(0.5, 0.5, 0.5)
    pdf.drawString(72, 60, "CoursePlatform, demo lesson material.")
    pdf.showPage()
    pdf.save()
    return ContentFile(
        buf.getvalue(), name=f"{slugify(lesson_title)}.pdf"
    )


def build_final_quiz(course: Course) -> None:
    quiz = Quiz.objects.create(
        course=course,
        lesson=None,
        title=f"{course.title}: Final Exam",
        passing_score=70,
        max_attempts=3,
    )
    questions = [
        (
            f"What is the main focus of '{course.title}'?",
            "single",
            [
                (course.category.name if course.category else "The topic", True),
                ("Unrelated trivia", False),
                ("Nothing in particular", False),
            ],
        ),
        (
            "Which habits help you learn this material effectively?",
            "multi",
            [
                ("Practicing with the examples", True),
                ("Revisiting unclear sections", True),
                ("Skipping every exercise", False),
            ],
        ),
        (
            "Hands-on practice improves retention.",
            "truefalse",
            [("True", True), ("False", False)],
        ),
    ]
    for order, (text, qtype, choices) in enumerate(questions, start=1):
        q = Question.objects.create(
            quiz=quiz, text=text, question_type=qtype, order=order
        )
        Choice.objects.bulk_create(
            [Choice(question=q, text=t, is_correct=c) for t, c in choices]
        )


class Command(BaseCommand):
    help = "Seed the catalog with a demo instructor and 30 tech courses."

    def add_arguments(self, parser):
        parser.add_argument(
            "--reset",
            action="store_true",
            help="Delete the demo instructor's existing courses first.",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        instructor, created = User.objects.get_or_create(
            email=DEMO_INSTRUCTOR["email"],
            defaults={
                "username": DEMO_INSTRUCTOR["email"],
                "full_name": DEMO_INSTRUCTOR["full_name"],
                "role": User.Role.INSTRUCTOR,
            },
        )
        if created:
            instructor.set_password(DEMO_INSTRUCTOR["password"])
            instructor.save()
            self.stdout.write(
                self.style.SUCCESS(
                    f"Created demo instructor {instructor.email}"
                )
            )
        elif instructor.role != User.Role.INSTRUCTOR:
            instructor.role = User.Role.INSTRUCTOR
            instructor.save(update_fields=["role"])

        if options["reset"]:
            deleted, _ = Course.objects.filter(
                instructor=instructor
            ).delete()
            self.stdout.write(
                self.style.WARNING(
                    f"Reset: removed {deleted} demo course objects."
                )
            )

        categories = {}
        for cat_name, *_ in CATALOG:
            if cat_name not in categories:
                categories[cat_name], _ = Category.objects.get_or_create(
                    name=cat_name
                )

        new_count = 0
        for cat_name, title, desc, lesson_titles in CATALOG:
            if Course.objects.filter(
                instructor=instructor, title=title
            ).exists():
                continue

            # No thumbnail: the frontend renders a contextual line icon
            # for courses without an uploaded image.
            course = Course(
                instructor=instructor,
                title=title,
                description=desc,
                category=categories[cat_name],
                status=Course.Status.PUBLISHED,
            )
            course.save()

            for order, lesson_title in enumerate(lesson_titles, start=1):
                lesson = Lesson(
                    course=course, title=lesson_title, order=order
                )
                lesson.pdf.save(
                    f"{slugify(title)}-{order}.pdf",
                    make_lesson_pdf(title, lesson_title),
                    save=False,
                )
                lesson.save()

            build_final_quiz(course)
            new_count += 1
            self.stdout.write(f"  + {title} ({len(lesson_titles)} lessons)")

        total = Course.objects.filter(instructor=instructor).count()
        self.stdout.write(
            self.style.SUCCESS(
                f"Done. Added {new_count} new course(s); "
                f"{total} total for {instructor.email}."
            )
        )
