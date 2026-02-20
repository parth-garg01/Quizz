import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import Login from './pages/Login';
import UsernameSetup from './pages/UsernameSetup';
import Dashboard from './pages/Dashboard';
import CreateQuiz from './pages/CreateQuiz';
import QuizLobby from './pages/QuizLobby';
import QuizPlay from './pages/QuizPlay';
import AdminQuiz from './pages/AdminQuiz';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { currentUser, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-grid">
        <div className="bg-radial-glow" />
        <div className="spinner" />
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" />;
  }
  return children;
};

// Public Route - redirect to dashboard if already logged in
const PublicRoute = ({ children }) => {
  const { currentUser, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-grid">
        <div className="bg-radial-glow" />
        <div className="spinner" />
      </div>
    );
  }

  if (currentUser) {
    return <Navigate to="/dashboard" />;
  }
  return children;
};

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <Router>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={
              <PublicRoute><Login /></PublicRoute>
            } />

            {/* Protected Routes */}
            <Route path="/setup-username" element={
              <ProtectedRoute><UsernameSetup /></ProtectedRoute>
            } />
            <Route path="/dashboard" element={
              <ProtectedRoute><Dashboard /></ProtectedRoute>
            } />
            <Route path="/create-quiz" element={
              <ProtectedRoute><CreateQuiz /></ProtectedRoute>
            } />
            <Route path="/quiz/:quizCode/lobby" element={
              <ProtectedRoute><QuizLobby /></ProtectedRoute>
            } />
            <Route path="/quiz/:quizCode/play" element={
              <ProtectedRoute><QuizPlay /></ProtectedRoute>
            } />
            <Route path="/quiz/:quizCode/admin" element={
              <ProtectedRoute><AdminQuiz /></ProtectedRoute>
            } />

            {/* Default redirect */}
            <Route path="/" element={<Navigate to="/dashboard" />} />
            <Route path="*" element={<Navigate to="/dashboard" />} />
          </Routes>
        </Router>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
