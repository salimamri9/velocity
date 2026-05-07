import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Dashboard from './pages/Dashboard';
import Courses from './pages/courses/Courses';
import Settings from './pages/Settings';
import MyLearning from './pages/MyLearning';
import LearningCourse from './pages/LearningCourse';
import CoursePreview from './pages/CoursePreview';
import InstructorCourseStudio from './pages/InstructorCourseStudio';
import InstructorAnalytics from './pages/InstructorAnalytics';
import { ToastProvider } from './components/ui/Toast';
import { authAPI } from './services/api';
import Sidebar from './components/Sidebar';

// Auth guard component
const PrivateRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const token = localStorage.getItem('access_token');
  const [ready, setReady] = React.useState(false);
  const [authorized, setAuthorized] = React.useState(Boolean(token));

  React.useEffect(() => {
    const bootstrap = async () => {
      if (!token) {
        setAuthorized(false);
        setReady(true);
        return;
      }
      try {
        const me = await authAPI.me();
        localStorage.setItem('user', JSON.stringify(me.data));
        setAuthorized(true);
      } catch {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user');
        setAuthorized(false);
      } finally {
        setReady(true);
      }
    };
    bootstrap();
  }, [token]);

  if (!ready) return null;
  return authorized ? <>{children}</> : <Navigate to="/login" replace />;
};

const AppShell: React.FC = () => {
  const location = useLocation();
  return (
    <PrivateRoute>
      <>
        <Sidebar />
        <div className="route-shell" key={location.pathname}>
          <Outlet />
        </div>
      </>
    </PrivateRoute>
  );
};

function App() {
  return (
    <ToastProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<AppShell />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/courses" element={<Courses />} />
            <Route path="/my-learning" element={<MyLearning />} />
            <Route path="/learning/:courseId" element={<LearningCourse />} />
            <Route path="/courses/:courseId" element={<CoursePreview />} />
            <Route path="/instructor/courses" element={<InstructorCourseStudio />} />
            <Route path="/instructor/analytics" element={<InstructorAnalytics />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
          <Route path="/" element={<Navigate to="/login" replace />} />
        </Routes>
      </Router>
    </ToastProvider>
  );
}

export default App;
