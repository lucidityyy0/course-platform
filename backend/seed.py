"""Seed rich demo data: categories, instructors, students, full courses.

Run with:  python seed.py
Regenerates course content from scratch each run (courses, lessons,
quizzes, enrollments are wiped and rebuilt). Demo users are preserved.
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
from courses.models import (  # noqa: E402
    Category,
    Course,
    Enrollment,
    Lesson,
)
from quizzes.models import Choice, Question, Quiz  # noqa: E402

UNSPLASH = "https://images.unsplash.com/{id}?auto=format&fit=crop&w=1400&q=80"


def img(photo_id):
    return UNSPLASH.format(id=photo_id)


def make_pdf(title, body):
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    c.setFont("Helvetica-Bold", 22)
    c.drawString(72, 760, title[:60])
    c.setFont("Helvetica", 13)
    y = 710
    for line in body:
        c.drawString(72, y, line[:90])
        y -= 24
    c.showPage()
    c.save()
    buf.seek(0)
    return ContentFile(buf.read(), name=f"{title}.pdf")


def get_or_create_user(email, full_name, role, password="password123", **extra):
    user, created = User.objects.get_or_create(
        email=email,
        defaults={"username": email, "full_name": full_name, "role": role},
    )
    if created:
        user.set_password(password)
        print(f"  + user {email} / {password}")
    user.full_name = full_name
    user.role = role
    for k, v in extra.items():
        setattr(user, k, v)
    user.save()
    return user


def build_quiz(course, lesson, title, passing, attempts, questions):
    quiz = Quiz.objects.create(
        course=course,
        lesson=lesson,
        title=title,
        passing_score=passing,
        max_attempts=attempts,
    )
    for order, (text, qtype, choices) in enumerate(questions, start=1):
        q = Question.objects.create(
            quiz=quiz, text=text, question_type=qtype, order=order
        )
        for ctext, correct in choices:
            Choice.objects.create(question=q, text=ctext, is_correct=correct)
    return quiz


# --- Course catalog -------------------------------------------------------

COURSES = [
    {
        "title": "Python for Data Science & AI",
        "subtitle": "Go from zero to building data pipelines and ML models.",
        "category": "Data Science",
        "level": Course.Level.BEGINNER,
        "hours": 28,
        "image": img("photo-1526379095098-d400fd0bf935"),
        "instructor": "dana",
        "description": (
            "Learn Python the practical way: by analyzing real datasets, "
            "automating work, and training your first machine learning "
            "models. No prior coding experience required."
        ),
        "long_description": (
            "This course is your complete on-ramp to a career in data. "
            "You will write Python from the very first lesson, work with "
            "NumPy and pandas to clean and reshape messy data, visualize "
            "insights with matplotlib, and finish by training and "
            "evaluating a supervised learning model with scikit-learn. "
            "Every module ends with a hands-on exercise and a downloadable "
            "reference PDF, and the course closes with a graded final exam "
            "that unlocks your verifiable certificate."
        ),
        "learn": [
            "Write clean, idiomatic Python for real data tasks",
            "Manipulate and clean datasets with pandas and NumPy",
            "Create clear visualizations that tell a story",
            "Train and evaluate a machine learning model end to end",
            "Structure a reproducible data science project",
        ],
        "skills": [
            "Python", "pandas", "NumPy", "Data Visualization",
            "scikit-learn", "Machine Learning",
        ],
        "prerequisites": (
            "No programming experience needed. Comfort with high school "
            "math and a willingness to practice is enough."
        ),
        "lessons": [
            ("Python Foundations",
             ["Variables, types, and control flow.",
              "Functions and modules.",
              "Working with files and the standard library."]),
            ("Data Wrangling with pandas",
             ["Series and DataFrames.",
              "Filtering, grouping, and joining.",
              "Handling missing data."]),
            ("Visualization & Storytelling",
             ["Plotting with matplotlib.",
              "Choosing the right chart.",
              "Designing for clarity."]),
            ("Your First ML Model",
             ["Train/test splits.",
              "Fitting a model with scikit-learn.",
              "Evaluating accuracy and avoiding overfitting."]),
        ],
        "practice": (
            "Practice: Python Foundations", 50, None,
            [("Which keyword defines a function in Python?", Question.Type.SINGLE,
              [("func", False), ("def", True), ("function", False)]),
             ("Python is dynamically typed.", Question.Type.TRUEFALSE,
              [("True", True), ("False", False)])],
        ),
        "final": (
            "Final Exam: Python for Data Science", 60, 3,
            [("Select all valid pandas objects.", Question.Type.MULTI,
              [("Series", True), ("DataFrame", True),
               ("Tensor", False), ("Vector", False)]),
             ("Which library trains ML models in this course?",
              Question.Type.SINGLE,
              [("requests", False), ("scikit-learn", True),
               ("flask", False)]),
             ("Overfitting means the model generalizes well.",
              Question.Type.TRUEFALSE,
              [("True", False), ("False", True)])],
        ),
    },
    {
        "title": "Modern React & TypeScript",
        "subtitle": "Build production UIs with hooks, types, and great UX.",
        "category": "Web Development",
        "level": Course.Level.INTERMEDIATE,
        "hours": 22,
        "image": img("photo-1633356122544-f134324a6cee"),
        "instructor": "marcus",
        "description": (
            "Build fast, type-safe React applications. Master hooks, "
            "component architecture, data fetching, and the patterns "
            "teams actually use in production."
        ),
        "long_description": (
            "Stop fighting React and start shipping. This course covers "
            "the modern React mental model: function components, the hook "
            "lifecycle, derived state, and composition. You will add "
            "end-to-end type safety with TypeScript, fetch and cache data "
            "the right way, and structure an app that scales beyond a "
            "weekend project. Finish with a graded exam and a certificate."
        ),
        "learn": [
            "Think in components and unidirectional data flow",
            "Use hooks correctly, including custom hooks",
            "Add full type safety with TypeScript",
            "Fetch, cache, and mutate server data cleanly",
            "Structure a maintainable, scalable React codebase",
        ],
        "skills": [
            "React", "TypeScript", "Hooks", "State Management",
            "Component Design", "Frontend Architecture",
        ],
        "prerequisites": (
            "Solid JavaScript fundamentals (functions, promises, ES "
            "modules). Prior React exposure helps but is not required."
        ),
        "lessons": [
            ("Components & JSX",
             ["Function components.", "Props and children.",
              "Rendering lists and conditionals."]),
            ("Hooks in Depth",
             ["useState and useEffect.", "Rules of hooks.",
              "Writing custom hooks."]),
            ("TypeScript for React",
             ["Typing props and state.", "Generics in components.",
              "Discriminated unions for UI state."]),
            ("Data Fetching Patterns",
             ["Loading and error states.", "Caching and invalidation.",
              "Optimistic updates."]),
        ],
        "practice": (
            "Practice: Hooks", 50, None,
            [("Which hook adds local state?", Question.Type.SINGLE,
              [("useState", True), ("useFetch", False),
               ("useThis", False)]),
             ("Hooks can be called inside loops.", Question.Type.TRUEFALSE,
              [("True", False), ("False", True)])],
        ),
        "final": (
            "Final Exam: Modern React", 60, 3,
            [("Select valid React hooks.", Question.Type.MULTI,
              [("useState", True), ("useEffect", True),
               ("useComponent", False), ("useRender", False)]),
             ("TypeScript adds types at which stage?",
              Question.Type.SINGLE,
              [("Runtime", False), ("Compile time", True),
               ("Never", False)])],
        ),
    },
    {
        "title": "Web Security Fundamentals",
        "subtitle": "Defend real apps against the most common attacks.",
        "category": "Security",
        "level": Course.Level.INTERMEDIATE,
        "hours": 18,
        "image": img("photo-1550751827-4bd374c3f58b"),
        "instructor": "dana",
        "description": (
            "Understand how web applications get hacked, and how to stop "
            "it. Covers the OWASP Top 10 with hands-on, defensive focus."
        ),
        "long_description": (
            "Security is everyone's job. This course walks through the "
            "attacks you will actually face, including injection, broken "
            "authentication, XSS, and misconfiguration, then shows the "
            "concrete defenses for each. The emphasis is defensive and "
            "practical: every lesson maps a threat to a mitigation you "
            "can apply in your own codebase this week."
        ),
        "learn": [
            "Reason about threats using the OWASP Top 10",
            "Prevent SQL injection and XSS by construction",
            "Design safe authentication and session handling",
            "Harden configuration and dependencies",
            "Build a security review habit into your workflow",
        ],
        "skills": [
            "Web Security", "OWASP", "Authentication",
            "Threat Modeling", "Secure Coding",
        ],
        "prerequisites": (
            "Familiarity with how web requests and a typical web app "
            "stack work. No prior security background required."
        ),
        "lessons": [
            ("The Attacker's Mindset",
             ["Trust boundaries.", "Attack surface.",
              "Reading the OWASP Top 10."]),
            ("Injection & XSS",
             ["Parameterized queries.", "Output encoding.",
              "Content Security Policy."]),
            ("Authentication & Sessions",
             ["Password storage.", "Session fixation.",
              "Multi-factor basics."]),
        ],
        "practice": (
            "Practice: Injection", 50, None,
            [("Best defense against SQL injection?",
              Question.Type.SINGLE,
              [("String concatenation", False),
               ("Parameterized queries", True),
               ("Hiding errors", False)]),
             ("XSS is an injection-class flaw.",
              Question.Type.TRUEFALSE,
              [("True", True), ("False", False)])],
        ),
        "final": (
            "Final Exam: Web Security", 60, 3,
            [("Select OWASP Top 10 categories.", Question.Type.MULTI,
              [("Injection", True), ("Broken Access Control", True),
               ("Fast Rendering", False), ("Large Images", False)]),
             ("Where should passwords be stored?",
              Question.Type.SINGLE,
              [("Plain text", False), ("Reversible cipher", False),
               ("Salted strong hash", True)])],
        ),
    },
    {
        "title": "SQL & Databases Masterclass",
        "subtitle": "Query, model, and optimize relational data with confidence.",
        "category": "Data Science",
        "level": Course.Level.BEGINNER,
        "hours": 16,
        "image": img("photo-1544383835-bda2bc66a55d"),
        "instructor": "marcus",
        "description": (
            "Master SQL from SELECT to window functions, and learn to "
            "design schemas that stay fast as data grows."
        ),
        "long_description": (
            "Data lives in databases, and SQL is how you talk to it. "
            "Starting from the very first query, you will progress to "
            "joins, aggregation, subqueries, and window functions, then "
            "learn relational modeling and indexing so your queries stay "
            "fast at scale. Practical throughout, with a final exam and "
            "certificate."
        ),
        "learn": [
            "Write expressive SELECT queries with joins and filters",
            "Aggregate and window over data for analytics",
            "Design normalized, sensible relational schemas",
            "Read query plans and add the right indexes",
            "Avoid the most common SQL performance traps",
        ],
        "skills": [
            "SQL", "Relational Modeling", "Indexing",
            "Query Optimization", "PostgreSQL",
        ],
        "prerequisites": "None. We start from the first SELECT statement.",
        "lessons": [
            ("Querying Basics",
             ["SELECT, WHERE, ORDER BY.", "Filtering and sorting.",
              "NULL handling."]),
            ("Joins & Aggregation",
             ["INNER and OUTER joins.", "GROUP BY and HAVING.",
              "Subqueries."]),
            ("Modeling & Performance",
             ["Normalization.", "Indexes and query plans.",
              "Avoiding N+1 patterns."]),
        ],
        "practice": (
            "Practice: Querying", 50, None,
            [("Which clause filters rows before grouping?",
              Question.Type.SINGLE,
              [("HAVING", False), ("WHERE", True), ("ORDER BY", False)]),
             ("An index can speed up reads.", Question.Type.TRUEFALSE,
              [("True", True), ("False", False)])],
        ),
        "final": (
            "Final Exam: SQL Masterclass", 60, 3,
            [("Select valid SQL join types.", Question.Type.MULTI,
              [("INNER", True), ("LEFT OUTER", True),
               ("SIDEWAYS", False), ("DIAGONAL", False)]),
             ("GROUP BY is used to aggregate rows.",
              Question.Type.TRUEFALSE,
              [("True", True), ("False", False)])],
        ),
    },
    {
        "title": "AWS Cloud Practitioner",
        "subtitle": "Understand the cloud and pass your first AWS milestone.",
        "category": "Cloud & DevOps",
        "level": Course.Level.BEGINNER,
        "hours": 20,
        "image": img("photo-1451187580459-43490279c0fa"),
        "instructor": "dana",
        "description": (
            "A clear, jargon-free tour of AWS: core services, the shared "
            "responsibility model, pricing, and cloud architecture basics."
        ),
        "long_description": (
            "The cloud can feel like an ocean of acronyms. This course "
            "gives you the map. You will understand compute, storage, "
            "networking, and databases on AWS, how billing actually "
            "works, and how the pieces fit into a resilient architecture. "
            "Designed to build real intuition, not memorized trivia."
        ),
        "learn": [
            "Explain core AWS compute, storage, and networking services",
            "Apply the shared responsibility model",
            "Reason about cloud cost and pricing models",
            "Sketch a basic, resilient cloud architecture",
            "Speak the cloud vocabulary with confidence",
        ],
        "skills": [
            "AWS", "Cloud Computing", "EC2", "S3",
            "Cloud Architecture",
        ],
        "prerequisites": "Basic familiarity with how the internet works.",
        "lessons": [
            ("Cloud Concepts",
             ["What the cloud is.", "Shared responsibility.",
              "Regions and availability zones."]),
            ("Core Services",
             ["EC2 and compute.", "S3 and storage.",
              "VPC networking basics."]),
            ("Cost & Architecture",
             ["Pricing models.", "Well-architected basics.",
              "Designing for failure."]),
        ],
        "practice": (
            "Practice: Cloud Concepts", 50, None,
            [("S3 is primarily a ... service.", Question.Type.SINGLE,
              [("Compute", False), ("Object storage", True),
               ("Database", False)]),
             ("The customer is responsible for everything in the cloud.",
              Question.Type.TRUEFALSE,
              [("True", False), ("False", True)])],
        ),
        "final": (
            "Final Exam: AWS Practitioner", 60, 3,
            [("Select AWS compute or storage services.",
              Question.Type.MULTI,
              [("EC2", True), ("S3", True),
               ("HTML", False), ("CSS", False)]),
             ("Regions contain availability zones.",
              Question.Type.TRUEFALSE,
              [("True", True), ("False", False)])],
        ),
    },
    {
        "title": "Git & GitHub Mastery",
        "subtitle": "Branch, rebase, and collaborate like a senior engineer.",
        "category": "Programming",
        "level": Course.Level.BEGINNER,
        "hours": 10,
        "image": img("photo-1556075798-4825dfaaf498"),
        "instructor": "marcus",
        "description": (
            "Stop fearing Git. Learn the mental model, the everyday "
            "workflow, and the recovery moves that save your work."
        ),
        "long_description": (
            "Git is a superpower once it clicks. This concise course "
            "builds the right mental model, the commit graph, then drills "
            "the daily workflow: branching, merging, rebasing, resolving "
            "conflicts, and collaborating through pull requests on "
            "GitHub. Short, practical, and confidence-building."
        ),
        "learn": [
            "Build an accurate mental model of the Git graph",
            "Branch, merge, and rebase without fear",
            "Resolve conflicts calmly and correctly",
            "Collaborate through clean pull requests",
            "Recover lost work with reflog and reset",
        ],
        "skills": [
            "Git", "GitHub", "Version Control",
            "Collaboration", "Code Review",
        ],
        "prerequisites": "Comfort using a terminal for basic commands.",
        "lessons": [
            ("The Commit Graph",
             ["Commits, branches, HEAD.", "Staging vs working tree.",
              "Reading git log."]),
            ("Branching & Merging",
             ["Feature branches.", "Merge vs rebase.",
              "Resolving conflicts."]),
            ("Collaboration on GitHub",
             ["Pull requests.", "Reviews.", "Recovering with reflog."]),
        ],
        "practice": (
            "Practice: Git Basics", 50, None,
            [("Which command stages a file?", Question.Type.SINGLE,
              [("git stage", False), ("git add", True),
               ("git commit", False)]),
             ("rebase rewrites commit history.", Question.Type.TRUEFALSE,
              [("True", True), ("False", False)])],
        ),
        "final": (
            "Final Exam: Git Mastery", 60, 3,
            [("Select ways to integrate a branch.", Question.Type.MULTI,
              [("merge", True), ("rebase", True),
               ("compile", False), ("deploy", False)]),
             ("git reflog can help recover lost commits.",
              Question.Type.TRUEFALSE,
              [("True", True), ("False", False)])],
        ),
    },
]


def run():
    print("Seeding rich demo data...")

    categories = {}
    for name in [
        "Programming",
        "Data Science",
        "Web Development",
        "Security",
        "Cloud & DevOps",
        "Design",
    ]:
        cat, _ = Category.objects.get_or_create(name=name)
        categories[name] = cat
    print(f"  categories: {', '.join(categories)}")

    instructors = {
        "dana": get_or_create_user(
            "instructor@demo.com",
            "Dr. Dana Reyes",
            User.Role.INSTRUCTOR,
            headline="Data Scientist & Educator",
            organization="CoursePlatform Labs",
            avatar_url="https://i.pravatar.cc/300?img=47",
            bio=(
                "Dana has spent a decade building data and security "
                "systems in industry and teaching the next generation of "
                "engineers. She believes in learning by doing and writing "
                "code from minute one."
            ),
        ),
        "marcus": get_or_create_user(
            "marcus@demo.com",
            "Marcus Lindqvist",
            User.Role.INSTRUCTOR,
            headline="Staff Software Engineer",
            organization="CoursePlatform Labs",
            avatar_url="https://i.pravatar.cc/300?img=12",
            bio=(
                "Marcus is a staff engineer who has shipped large React "
                "and data platforms. He focuses on the patterns teams "
                "actually use in production, not academic toy examples."
            ),
        ),
    }

    student = get_or_create_user(
        "student@demo.com", "Sam Student", User.Role.STUDENT
    )

    # Full regeneration of course content for a clean, rich catalog.
    Enrollment.objects.all().delete()
    Quiz.objects.all().delete()
    Lesson.objects.all().delete()
    Course.objects.all().delete()

    created = []
    for spec in COURSES:
        course = Course.objects.create(
            instructor=instructors[spec["instructor"]],
            title=spec["title"],
            subtitle=spec["subtitle"],
            description=spec["description"],
            long_description=spec["long_description"],
            level=spec["level"],
            estimated_hours=spec["hours"],
            language="English",
            image_url=spec["image"],
            what_you_will_learn=spec["learn"],
            skills=spec["skills"],
            prerequisites=spec["prerequisites"],
            category=categories[spec["category"]],
            status=Course.Status.PUBLISHED,
        )
        lessons = []
        for i, (ltitle, body) in enumerate(spec["lessons"], start=1):
            lessons.append(
                Lesson.objects.create(
                    course=course,
                    title=f"{i}. {ltitle}",
                    order=i,
                    pdf=make_pdf(f"{course.slug}-{i}", body),
                )
            )
        pt, pp, pa, pq = spec["practice"]
        build_quiz(course, lessons[0], pt, pp, pa, pq)
        ft, fp, fa, fq = spec["final"]
        build_quiz(course, None, ft, fp, fa, fq)
        created.append(course)
        print(f"  + {course.title} ({len(lessons)} lessons)")

    # Enroll the demo student in two courses for a populated dashboard.
    for course in created[:2]:
        Enrollment.objects.get_or_create(student=student, course=course)

    print(f"Done. {len(created)} courses seeded.")


if __name__ == "__main__":
    run()
