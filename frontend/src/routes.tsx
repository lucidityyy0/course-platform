import { Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { ProtectedRoute } from "./auth/ProtectedRoute";
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";
import { Catalog } from "./pages/student/Catalog";
import { CourseDetail } from "./pages/student/CourseDetail";
import { MyLearning } from "./pages/student/MyLearning";
import { LearnCourse } from "./pages/student/LearnCourse";
import { QuizPage } from "./pages/student/QuizPage";
import { Certificates } from "./pages/student/Certificates";
import { InstructorDashboard } from "./pages/instructor/Dashboard";
import { CourseWizard } from "./pages/instructor/CourseWizard";
import { CourseEditor } from "./pages/instructor/CourseEditor";
import { QuizBuilder } from "./pages/instructor/QuizBuilder";

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Catalog />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="courses/:slug" element={<CourseDetail />} />

        <Route
          path="my-learning"
          element={
            <ProtectedRoute role="student">
              <MyLearning />
            </ProtectedRoute>
          }
        />
        <Route
          path="learn/:slug"
          element={
            <ProtectedRoute role="student">
              <LearnCourse />
            </ProtectedRoute>
          }
        />
        <Route
          path="learn/:slug/lesson/:lessonId"
          element={
            <ProtectedRoute role="student">
              <LearnCourse />
            </ProtectedRoute>
          }
        />
        <Route
          path="quiz/:quizId"
          element={
            <ProtectedRoute role="student">
              <QuizPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="certificates"
          element={
            <ProtectedRoute role="student">
              <Certificates />
            </ProtectedRoute>
          }
        />

        <Route
          path="instructor"
          element={
            <ProtectedRoute role="instructor">
              <InstructorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="instructor/courses/new"
          element={
            <ProtectedRoute role="instructor">
              <CourseWizard />
            </ProtectedRoute>
          }
        />
        <Route
          path="instructor/courses/:slug"
          element={
            <ProtectedRoute role="instructor">
              <CourseEditor />
            </ProtectedRoute>
          }
        />
        <Route
          path="instructor/courses/:slug/final-quiz"
          element={
            <ProtectedRoute role="instructor">
              <QuizBuilder />
            </ProtectedRoute>
          }
        />
        <Route
          path="instructor/lessons/:lessonId/quiz"
          element={
            <ProtectedRoute role="instructor">
              <QuizBuilder />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
