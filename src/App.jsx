import React, { useState, useEffect } from "react";
import LoginPage from "./components/LoginPage";
import Layout from "./components/Layout";
import AdminDashboard from "./components/AdminDashboard";
import FacultyDashboard from "./components/FacultyDashboard";
import StudentPortalView from "./components/StudentPortalView";
import StudentDetailModal from "./components/StudentDetailModal";
import AIAdvisorModal from "./components/AIAdvisorModal";

const SESSION_USER_KEY = "academipulse_user";

function getDefaultTabForRole(role) {
  if (role === "admin") return "Student Management";
  if (role === "student") return "My Overview";
  return "Overview";
}

function readStoredUser() {
  try {
    const raw = sessionStorage.getItem(SESSION_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.role && parsed?.data) return parsed;
  } catch {
    // Ignore invalid storage
  }
  return null;
}

export default function App() {
  /* ---- Theme state (Dark/Light mode) ---- */
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem("theme");
    if (saved) return saved === "dark";
    return (
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    );
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [darkMode]);

  /* ---- Auth state (locked per authenticated session) ---- */
  const [currentUser, setCurrentUser] = useState(() => readStoredUser());
  const [activeTab, setActiveTab] = useState(() =>
    currentUser ? getDefaultTabForRole(currentUser.role) : "Overview"
  );
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [aiTargetStudent, setAiTargetStudent] = useState(null);

  /* ---- Handle login ---- */
  const handleLogin = (role, data) => {
    const sessionUser = { role, data };
    setCurrentUser(sessionUser);
    try {
      sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(sessionUser));
    } catch {
      // Ignore storage quota errors
    }
    setActiveTab(getDefaultTabForRole(role));
  };

  /* ---- Handle logout ---- */
  const handleLogout = () => {
    setCurrentUser(null);
    setSelectedStudent(null);
    setAiTargetStudent(null);
    setActiveTab("Overview");
    try {
      sessionStorage.removeItem(SESSION_USER_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  /* ============================================================ */
  /*  Not authenticated → Login Page                               */
  /* ============================================================ */
  if (!currentUser) {
    return (
      <LoginPage
        onLogin={handleLogin}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
      />
    );
  }

  /* ============================================================ */
  /*  Authenticated → Locked Role Dashboard                        */
  /* ============================================================ */
  return (
    <Layout
      user={currentUser}
      onLogout={handleLogout}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      darkMode={darkMode}
      setDarkMode={setDarkMode}
    >
      {currentUser.role === "admin" && (
        <AdminDashboard activeTab={activeTab} />
      )}

      {currentUser.role === "faculty" && (
        <FacultyDashboard
          activeTab={activeTab}
          onSelectStudent={(student) => setSelectedStudent(student)}
        />
      )}

      {currentUser.role === "student" && (
        <StudentPortalView
          user={currentUser.data}
          activeTab={activeTab}
        />
      )}

      {/* Student Detail Modal (Faculty) */}
      {currentUser.role === "faculty" && selectedStudent && (
        <StudentDetailModal
          student={selectedStudent}
          onClose={() => setSelectedStudent(null)}
          onOpenAIPlan={(student) => {
            setAiTargetStudent(student);
            setSelectedStudent(null);
          }}
        />
      )}

      {/* AI Advisor Modal (Faculty) */}
      {currentUser.role === "faculty" && aiTargetStudent && (
        <AIAdvisorModal
          student={aiTargetStudent}
          onClose={() => setAiTargetStudent(null)}
        />
      )}
    </Layout>
  );
}
