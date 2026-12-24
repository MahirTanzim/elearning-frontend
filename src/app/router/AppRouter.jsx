import { Route, Routes } from 'react-router-dom'
import {
  ForgotPasswordPage,
  LoginPage,
  OAuthSuccessPage,
  ProtectedRoute,
  RegisterPage,
  ResetPasswordPage,
  VerifyEmailPage,
} from '../../features/authentication'
import {
  AdminApplicationDetailPage,
  AdminApplicationsPage,
  AdminCourseDetailPage,
  AdminCoursesPage,
  AdminPage,
  AdminUserDetailPage,
  AdminUsersPage,
} from '../../features/admin'
import { HomePage } from '../../features/dashboard'
import { ProfilePage } from '../../features/users'
import {
  BecomeInstructorPage,
  PublicInstructorPage,
  PublicInstructorsPage,
} from '../../features/instructors'
import {
  CatalogPage,
  CourseEditorPage,
  CoursePage,
  InstructorCoursesPage,
} from '../../features/courses'
import { FakePayPage } from '../../features/payments'
import { MyLearningPage } from '../../features/enrollments'
import { LearnPage } from '../../features/lessons'

export default function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/instructors" element={<PublicInstructorsPage />} />
      <Route path="/instructors/:id" element={<PublicInstructorPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/oauth2/success" element={<OAuthSuccessPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/become-instructor" element={<BecomeInstructorPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/profile" element={<ProfilePage />} />
      </Route>
      <Route element={<ProtectedRoute roles={['ADMIN']} />}>
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/admin/instructor-applications" element={<AdminApplicationsPage />} />
        <Route path="/admin/instructor-applications/:id" element={<AdminApplicationDetailPage />} />
      </Route>
      <Route element={<ProtectedRoute roles={['INSTRUCTOR']} />}>
        <Route path="/instructor/courses" element={<InstructorCoursesPage />} />
        <Route path="/instructor/courses/new" element={<CourseEditorPage key="new" />} />
        <Route path="/instructor/courses/:id" element={<CourseEditorPage key="edit" />} />
      </Route>
      <Route path="/admin/courses" element={<AdminCoursesPage />} />
      <Route path="/admin/courses/:id" element={<AdminCourseDetailPage />} />
      <Route path="/courses" element={<CatalogPage />} />
      <Route path="/courses/:slug" element={<CoursePage />} />
      <Route path="/my-learning" element={<MyLearningPage />} />
      <Route path="/pay/fake/:orderId" element={<FakePayPage />} />
      <Route path="/learn/:courseId" element={<LearnPage />} />
      <Route path="/learn/:courseId/lessons/:lessonId" element={<LearnPage />} />
      <Route path="/admin/users" element={<AdminUsersPage />} />
      <Route path="/admin/users/:id" element={<AdminUserDetailPage />} />
    </Routes>
  )
}
