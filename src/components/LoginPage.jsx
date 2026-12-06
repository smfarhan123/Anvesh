import React, { useState, useEffect, useRef } from "react";
import {
  Activity,
  GraduationCap,
  UserCircle,
  LogIn,
  Sun,
  Moon,
  AlertCircle,
  Loader2,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { authenticateAppUser } from "../lib/academiService";

/* ================================================================== */
/*  LOGIN PAGE                                                         */
/* ================================================================== */
export default function LoginPage({ onLogin, darkMode, setDarkMode }) {
  // portalMode: "faculty" | "student" | "admin"
  const [portalMode, setPortalMode] = useState("faculty");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Quick-fill directory (emails & display names only — never bypasses password)
  const [facultyDirectory, setFacultyDirectory] = useState([]);
  const [studentDirectory, setStudentDirectory] = useState([]);

  const passwordInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data, error } = await supabase
          .from("app_users")
          .select("id, email, role, full_name, roll_no, department")
          .in("role", ["faculty", "student"])
          .order("created_at", { ascending: true });

        if (!active || error || !data) return;
        setFacultyDirectory(data.filter((u) => u.role === "faculty"));
        setStudentDirectory(
          data
            .filter((u) => u.role === "student")
            .sort((a, b) => (a.roll_no || "").localeCompare(b.roll_no || ""))
        );
      } catch {
        // Quick-fill directory is optional; login works independently
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const switchMode = (nextMode) => {
    setPortalMode(nextMode);
    setErrorMsg("");
    setPassword("");
    setEmail("");
  };

  const handleQuickFill = (presetEmail) => {
    setEmail(presetEmail);
    setErrorMsg("");
    passwordInputRef.current?.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSubmitting(true);

    try {
      const { user, error } = await authenticateAppUser({
        email,
        password,
        role: portalMode,
      });

      if (error || !user) {
        setErrorMsg(
          error || "Invalid credentials or unauthorized portal for this account."
        );
        return;
      }

      onLogin(portalMode, user);
    } finally {
      setSubmitting(false);
    }
  };

  const isAdminMode = portalMode === "admin";

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-4">
      {setDarkMode && (
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="fixed right-4 top-4 z-50 flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/10 text-white shadow-lg backdrop-blur-md transition-colors hover:bg-white/20"
          title="Toggle Theme"
          aria-label="Toggle Theme"
        >
          {darkMode ? (
            <Sun size={18} className="text-amber-400" />
          ) : (
            <Moon size={18} className="text-slate-300" />
          )}
        </button>
      )}

      {/* Decorative glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-1/3 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-600/20 blur-[120px]" />
      </div>

      <div className="relative w-full max-w-md">
        {/* ========== BRAND HEADER ========== */}
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 shadow-lg shadow-indigo-600/30">
            <Activity size={28} className="text-white" strokeWidth={2.5} />
          </div>
          <h1 className="text-2xl font-bold text-white">AcademiPulse</h1>
          <p className="mt-1 text-sm text-indigo-300">
            GPREC Portal Authentication
          </p>
        </div>

        {/* ========== CARD ========== */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-6 shadow-2xl backdrop-blur-xl">
          {/* ---- Portal Selector (Faculty / Student) or Admin Mode Banner ---- */}
          {!isAdminMode ? (
            <div className="mb-6 flex rounded-xl bg-white/10 p-1">
              <button
                type="button"
                onClick={() => switchMode("faculty")}
                className={`flex-1 rounded-lg py-2.5 text-sm font-semibold transition-all ${
                  portalMode === "faculty"
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Faculty Portal
              </button>
              <button
                type="button"
                onClick={() => switchMode("student")}
                className={`flex-1 rounded-lg py-2.5 text-sm font-semibold transition-all ${
                  portalMode === "student"
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Student Portal
              </button>
            </div>
          ) : (
            <div className="mb-6 flex items-center justify-between rounded-xl border border-violet-400/30 bg-violet-500/15 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck size={18} className="text-violet-300" />
                <div>
                  <p className="text-sm font-semibold text-white">
                    Admin Sign-In
                  </p>
                  <p className="text-[11px] text-violet-200/80">
                    Restricted Control Center
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => switchMode("faculty")}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/10 px-2.5 py-1 text-xs font-medium text-slate-200 transition-colors hover:bg-white/20"
              >
                <ArrowLeft size={12} />
                Back
              </button>
            </div>
          )}

          {/* ---- Red Error Banner ---- */}
          {errorMsg && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-lg border border-red-500/40 bg-red-500/15 px-3.5 py-2.5 text-xs font-medium text-red-200"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0 text-red-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* ---- Credentials Form ---- */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                {portalMode === "student"
                  ? "Student Email"
                  : portalMode === "admin"
                  ? "Administrator Email"
                  : "Faculty Email"}
              </label>
              <input
                type="email"
                required
                placeholder={
                  portalMode === "student"
                    ? "239x1a05d1@gprec.ac.in"
                    : portalMode === "admin"
                    ? "admin@gprec.ac.in"
                    : "govardhan.reddy@gprec.ac.in"
                }
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorMsg) setErrorMsg("");
                }}
                className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Password
              </label>
              <input
                ref={passwordInputRef}
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMsg) setErrorMsg("");
                }}
                className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={`flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold text-white shadow-md transition-colors disabled:opacity-60 ${
                isAdminMode
                  ? "bg-violet-600 hover:bg-violet-700"
                  : "bg-indigo-600 hover:bg-indigo-700"
              }`}
            >
              {submitting ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <LogIn size={16} />
              )}
              {submitting
                ? "Verifying Credentials..."
                : isAdminMode
                ? "Sign In to Admin Control"
                : portalMode === "student"
                ? "Sign In as Student"
                : "Sign In as Faculty"}
            </button>
          </form>

          {/* ---- Quick-fill presets (Faculty & Student modes only) ---- */}
          {portalMode === "faculty" && facultyDirectory.length > 0 && (
            <div className="mt-5 pt-2">
              <p className="mb-2 text-center text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Quick-Fill Faculty Email
              </p>
              <div className="max-h-40 space-y-2 overflow-y-auto pr-1">
                {facultyDirectory.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => handleQuickFill(f.email)}
                    className="flex w-full items-center gap-3 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-left transition-colors hover:bg-white/10"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-indigo-400">
                      <GraduationCap size={16} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">
                        {f.full_name}
                      </p>
                      <p className="truncate text-[11px] text-slate-400">
                        {f.email}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {portalMode === "student" && studentDirectory.length > 0 && (
            <div className="mt-5 pt-2">
              <p className="mb-2 text-center text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Quick-Fill Student Email
              </p>
              <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
                {studentDirectory.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleQuickFill(s.email)}
                    className="flex w-full items-center gap-3 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-left transition-colors hover:bg-white/10"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-indigo-400">
                      <UserCircle size={16} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">
                        {s.full_name}
                      </p>
                      <p className="truncate text-[11px] text-slate-400">
                        {s.roll_no} &middot; {s.email}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ---- Discreet Admin Portal Access divider & link ---- */}
          {!isAdminMode && (
            <div className="mt-5 border-t border-white/10 pt-3.5 text-center">
              <button
                type="button"
                onClick={() => switchMode("admin")}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-indigo-300"
              >
                <ShieldCheck size={13} />
                Admin Portal Access
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="mt-4 text-center text-xs text-slate-500">
          G. Pulla Reddy Engineering College (Autonomous) &middot; Kurnool
        </p>
      </div>
    </div>
  );
}
