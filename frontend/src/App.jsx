import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import AdminLayout from "./pages/AdminLayout";
import StudentLayout from "./pages/StudentLayout";
import AdminDashboard from "./pages/AdminDashboard";
import StudentsPage from "./pages/StudentsPage";
import FacultyPage from "./pages/FacultyPage";
import CoursesPage from "./pages/CoursesPage";
import AssignCoursesPage from "./pages/AssignCoursesPage";
import CoursesTakenPage from "./pages/CoursesTakenPage";
import PromotePage from "./pages/PromotePage";
import FormsPage from "./pages/FormsPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import PassedOutPage from "./pages/PassedOutPage";
import IncompleteCoursesPage from "./pages/IncompleteCoursesPage";
import StudentDashboard from "./pages/StudentDashboard";
import StudentFormsPage from "./pages/StudentFormsPage";
import ChangePasswordPage from "./pages/ChangePasswordPage";
import { NotFound } from "./pages/Placeholders";

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.user_type === "Admin" ? "/admin" : "/student"} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<RootRedirect />} />

          {/* Admin */}
          <Route element={<ProtectedRoute allowedRole="Admin" />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="students" element={<StudentsPage />} />
              <Route path="promote" element={<PromotePage />} />
              <Route path="faculty" element={<FacultyPage />} />
              <Route path="courses" element={<CoursesPage />} />
              <Route path="assign-courses" element={<AssignCoursesPage />} />
              <Route path="courses-taken" element={<CoursesTakenPage />} />
              <Route path="forms" element={<FormsPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="passed-out" element={<PassedOutPage />} />
              <Route path="incomplete-courses" element={<IncompleteCoursesPage />} />
            </Route>
          </Route>

          {/* Student */}
          <Route element={<ProtectedRoute allowedRole="Student" />}>
            <Route path="/student" element={<StudentLayout />}>
              <Route index element={<StudentDashboard />} />
              <Route path="forms" element={<StudentFormsPage />} />
              <Route path="change-password" element={<ChangePasswordPage />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
