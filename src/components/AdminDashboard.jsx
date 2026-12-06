import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Users,
  UserPlus,
  UserCog,
  Pencil,
  Trash2,
  Search,
  RefreshCw,
  Loader2,
  X,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
  GraduationCap,
  KeyRound,
  AlertTriangle,
} from "lucide-react";
import {
  fetchAllStudentsWithRecords,
  fetchFacultyRoster,
  createStudentAccount,
  updateStudentAccountAndRecord,
  deleteStudentAccount,
  createFacultyAccount,
  updateFacultyAccount,
  deleteFacultyAccount,
  DEFAULT_SUBJECT_TEMPLATES,
} from "../lib/academiService";
import { calculateTheoryInternal } from "../utils/scheme2023";

const riskBadgeStyle = {
  Critical: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400",
  Medium: "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400",
  Safe: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400",
};

const emptyNewStudent = {
  name: "",
  rollNo: "",
  email: "",
  password: "",
  department: "CSE-D",
  attendance: "75",
  currentCgpa: "7.5",
  riskLevel: "Safe",
};

const emptyNewFaculty = {
  name: "",
  email: "",
  password: "",
  department: "CSE-D",
};

/* ================================================================== */
/*  Create Student Modal                                               */
/* ================================================================== */
function CreateStudentModal({ onClose, onCreated }) {
  const [form, setForm] = useState(emptyNewStudent);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await createStudentAccount(form);
      onCreated(`Created student account for ${form.name} (${form.rollNo.toUpperCase()}).`);
      onClose();
    } catch (err) {
      setError(err.message || "Failed to create student account.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400"
        >
          <X size={16} />
        </button>

        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
            <UserPlus size={20} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Create Student Account
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Provisions login credentials and Scheme 2023 academic record
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
            <AlertCircle size={15} className="shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Full Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g. R. Karthik"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Roll No
              </label>
              <input
                type="text"
                required
                placeholder="e.g. 239X1A05D6"
                value={form.rollNo}
                onChange={(e) =>
                  setForm({ ...form, rollNo: e.target.value.toUpperCase() })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm uppercase text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Email Address
              </label>
              <input
                type="email"
                required
                placeholder="239x1a05d6@gprec.ac.in"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Password
              </label>
              <input
                type="text"
                required
                placeholder="Initial password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Section / Department
              </label>
              <input
                type="text"
                required
                placeholder="CSE-D"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Risk Level
              </label>
              <select
                value={form.riskLevel}
                onChange={(e) => setForm({ ...form, riskLevel: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="Safe">Safe</option>
                <option value="Medium">Medium</option>
                <option value="Critical">Critical</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Overall Attendance (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step="0.1"
                required
                value={form.attendance}
                onChange={(e) => setForm({ ...form, attendance: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                CGPA (out of 10)
              </label>
              <input
                type="number"
                min={0}
                max={10}
                step="0.01"
                required
                value={form.currentCgpa}
                onChange={(e) => setForm({ ...form, currentCgpa: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving && <Loader2 size={15} className="animate-spin" />}
              Create Student
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ================================================================== */
/*  Edit All Student Details Modal                                     */
/* ================================================================== */
function EditStudentModal({ student, onClose, onSaved }) {
  const initialSubjects = DEFAULT_SUBJECT_TEMPLATES.map((tpl) => {
    const existing = student.subjects?.find((s) => s.code === tpl.code);
    return {
      code: tpl.code,
      name: existing?.name || tpl.name,
      attendance: existing?.attendance ?? student.attendance ?? 75,
      s1: existing?.s1 ?? existing?.internal1 ?? 30,
      s2: existing?.s2 ?? existing?.internal2 ?? 30,
      quiz: existing?.quiz ?? existing?.quiz1 ?? 8,
    };
  });

  const [form, setForm] = useState({
    name: student.name || "",
    rollNo: student.rollNo || "",
    email: student.email || "",
    password: student.password || "",
    department: student.department || "CSE-D",
    attendance: student.attendance ?? 0,
    currentCgpa: student.currentCgpa ?? 0,
    riskLevel: student.riskLevel || "Safe",
    subjects: initialSubjects,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const updateSubjectField = (index, field, value) => {
    setForm((prev) => {
      const nextSubjects = [...prev.subjects];
      nextSubjects[index] = { ...nextSubjects[index], [field]: value };
      return { ...prev, subjects: nextSubjects };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await updateStudentAccountAndRecord({
        userId: student.userId || student.id,
        originalRollNo: student.rollNo,
        ...form,
      });
      onSaved(`Updated all records for ${form.name} (${form.rollNo.toUpperCase()}).`);
      onClose();
    } catch (err) {
      setError(err.message || "Failed to update student record.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400"
        >
          <X size={16} />
        </button>

        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
            <Pencil size={18} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Edit All Details — {student.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Update credentials, overall metrics, and per-subject Scheme 2023 scores
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
            <AlertCircle size={15} className="shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Account & Overall Metrics */}
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Full Name
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Roll No
              </label>
              <input
                type="text"
                required
                value={form.rollNo}
                onChange={(e) =>
                  setForm({ ...form, rollNo: e.target.value.toUpperCase() })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm uppercase text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Email
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Password
              </label>
              <input
                type="text"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Section / Dept
              </label>
              <input
                type="text"
                required
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Overall Attendance (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step="0.1"
                required
                value={form.attendance}
                onChange={(e) => setForm({ ...form, attendance: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                CGPA
              </label>
              <input
                type="number"
                min={0}
                max={10}
                step="0.01"
                required
                value={form.currentCgpa}
                onChange={(e) => setForm({ ...form, currentCgpa: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Risk Level
              </label>
              <select
                value={form.riskLevel}
                onChange={(e) => setForm({ ...form, riskLevel: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="Safe">Safe</option>
                <option value="Medium">Medium</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
          </div>

          {/* 4 Subject Scores Table */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/60">
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Subject Scores (Scheme 2023)
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Edit attendance (0–100%), S1 (0–40), S2 (0–40), and Quiz (0–10)
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="px-4 py-2.5 font-semibold">Subject</th>
                    <th className="px-3 py-2.5 font-semibold">Attendance %</th>
                    <th className="px-3 py-2.5 font-semibold">S1 (/40)</th>
                    <th className="px-3 py-2.5 font-semibold">S2 (/40)</th>
                    <th className="px-3 py-2.5 font-semibold">Quiz (/10)</th>
                    <th className="px-3 py-2.5 text-center font-semibold">Live CIA</th>
                  </tr>
                </thead>
                <tbody>
                  {form.subjects.map((sub, idx) => {
                    let previewCIA = "—";
                    try {
                      previewCIA = `${calculateTheoryInternal(sub).totalCIA30}/30`;
                    } catch {
                      previewCIA = "Invalid";
                    }

                    return (
                      <tr
                        key={sub.code}
                        className="border-b border-slate-100 last:border-0 dark:border-slate-800"
                      >
                        <td className="px-4 py-2.5">
                          <p className="font-semibold text-slate-800 dark:text-slate-100">
                            {sub.code}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {sub.name}
                          </p>
                        </td>
                        <td className="px-3 py-2.5">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            step="0.1"
                            required
                            value={sub.attendance}
                            onChange={(e) =>
                              updateSubjectField(idx, "attendance", e.target.value)
                            }
                            className="w-24 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          />
                        </td>
                        <td className="px-3 py-2.5">
                          <input
                            type="number"
                            min={0}
                            max={40}
                            step="0.5"
                            required
                            value={sub.s1}
                            onChange={(e) =>
                              updateSubjectField(idx, "s1", e.target.value)
                            }
                            className="w-20 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          />
                        </td>
                        <td className="px-3 py-2.5">
                          <input
                            type="number"
                            min={0}
                            max={40}
                            step="0.5"
                            required
                            value={sub.s2}
                            onChange={(e) =>
                              updateSubjectField(idx, "s2", e.target.value)
                            }
                            className="w-20 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          />
                        </td>
                        <td className="px-3 py-2.5">
                          <input
                            type="number"
                            min={0}
                            max={10}
                            step="0.5"
                            required
                            value={sub.quiz}
                            onChange={(e) =>
                              updateSubjectField(idx, "quiz", e.target.value)
                            }
                            className="w-20 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          />
                        </td>
                        <td className="px-3 py-2.5 text-center font-bold text-indigo-600 dark:text-indigo-400">
                          {previewCIA}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving && <Loader2 size={15} className="animate-spin" />}
              Save All Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ================================================================== */
/*  Edit Faculty Credentials Modal                                     */
/* ================================================================== */
function EditFacultyModal({ faculty, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: faculty.full_name || "",
    email: faculty.email || "",
    password: faculty.password || "",
    department: faculty.department || "CSE-D",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await updateFacultyAccount({ id: faculty.id, ...form });
      onSaved(`Updated faculty credentials for ${form.name}.`);
      onClose();
    } catch (err) {
      setError(err.message || "Failed to update faculty account.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400"
        >
          <X size={16} />
        </button>

        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
            <KeyRound size={18} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Edit Faculty Credentials
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {faculty.full_name}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
            <AlertCircle size={15} className="shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Full Name
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Email
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Password
            </label>
            <input
              type="text"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Department
            </label>
            <input
              type="text"
              required
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving && <Loader2 size={15} className="animate-spin" />}
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ================================================================== */
/*  Confirm Delete Modal                                               */
/* ================================================================== */
function ConfirmDeleteModal({ title, description, confirmLabel, onCancel, onConfirm }) {
  const [deleting, setDeleting] = useState(false);

  const handleConfirm = async () => {
    setDeleting(true);
    try {
      await onConfirm();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400">
            <AlertTriangle size={20} />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {title}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              This action permanently updates the live database.
            </p>
          </div>
        </div>

        <p className="mb-5 text-sm text-slate-600 dark:text-slate-300">
          {description}
        </p>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={handleConfirm}
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
          >
            {deleting && <Loader2 size={14} className="animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/*  ADMIN DASHBOARD                                                    */
/* ================================================================== */
export default function AdminDashboard({ activeTab = "Student Management" }) {
  const [students, setStudents] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");
  const [search, setSearch] = useState("");

  // Student Modals
  const [showCreateStudent, setShowCreateStudent] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [deletingStudent, setDeletingStudent] = useState(null);

  // Faculty Form & Modals
  const [newFaculty, setNewFaculty] = useState(emptyNewFaculty);
  const [hiringFaculty, setHiringFaculty] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState(null);
  const [deletingFaculty, setDeletingFaculty] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [stuData, facData] = await Promise.all([
        fetchAllStudentsWithRecords({ includePasswords: true }),
        fetchFacultyRoster(),
      ]);
      setStudents(stuData);
      setFacultyList(facData);
    } catch (err) {
      console.error("AdminDashboard load error:", err);
      setError(err.message || "Failed to load records from Supabase.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const notifySuccess = (msg) => {
    setBanner(msg);
    setTimeout(() => setBanner(""), 4000);
    loadData();
  };

  const filteredStudents = useMemo(() => {
    if (!search.trim()) return students;
    const q = search.trim().toLowerCase();
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
    );
  }, [students, search]);

  const handleHireFaculty = async (e) => {
    e.preventDefault();
    setError("");
    setHiringFaculty(true);
    try {
      await createFacultyAccount(newFaculty);
      const createdName = newFaculty.name;
      setNewFaculty(emptyNewFaculty);
      notifySuccess(`Hired ${createdName} and created faculty account.`);
    } catch (err) {
      setError(err.message || "Failed to create faculty account.");
    } finally {
      setHiringFaculty(false);
    }
  };

  const isFacultyTab =
    activeTab.toLowerCase().trim() === "faculty roster";

  return (
    <div className="space-y-6">
      {/* Status Banner */}
      {banner && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
          <CheckCircle2 size={16} className="shrink-0" />
          {banner}
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
          <span className="flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            {error}
          </span>
          <button
            type="button"
            onClick={loadData}
            className="rounded-md bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      )}

      {/* ============================================================ */}
      {/*  TAB 1: STUDENT MANAGEMENT                                    */}
      {/* ============================================================ */}
      {!isFacultyTab && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Student Management
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Create, edit, and remove student accounts &amp; Scheme 2023 academic records
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={loadData}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
                Refresh
              </button>
              <button
                type="button"
                onClick={() => setShowCreateStudent(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
              >
                <UserPlus size={16} />
                Create Student Account
              </button>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                <Users size={20} />
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Total Students</p>
                <p className="text-xl font-bold text-slate-800 dark:text-white">{students.length}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400">
                <ShieldAlert size={20} />
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Critical Risk</p>
                <p className="text-xl font-bold text-slate-800 dark:text-white">
                  {students.filter((s) => s.riskLevel === "Critical").length}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                <AlertTriangle size={20} />
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Medium Risk</p>
                <p className="text-xl font-bold text-slate-800 dark:text-white">
                  {students.filter((s) => s.riskLevel === "Medium").length}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <GraduationCap size={20} />
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Safe Standing</p>
                <p className="text-xl font-bold text-slate-800 dark:text-white">
                  {students.filter((s) => s.riskLevel === "Safe").length}
                </p>
              </div>
            </div>
          </div>

          {/* Students Table Card */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Active Student Directory
              </h3>
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search name, roll no, or email…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-64 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm text-slate-700 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                />
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-500">
                <Loader2 size={18} className="animate-spin text-indigo-500" />
                Loading student accounts from Supabase…
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
                      <th className="px-5 py-3 font-semibold">Student</th>
                      <th className="px-4 py-3 font-semibold">Roll No</th>
                      <th className="px-4 py-3 font-semibold">Section</th>
                      <th className="px-4 py-3 font-semibold">Attendance</th>
                      <th className="px-4 py-3 font-semibold">CGPA</th>
                      <th className="px-4 py-3 font-semibold">Risk Level</th>
                      <th className="px-5 py-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                          No student records found.
                        </td>
                      </tr>
                    )}
                    {filteredStudents.map((s) => (
                      <tr
                        key={s.id}
                        className="border-b border-slate-100 last:border-0 hover:bg-slate-50 dark:border-slate-800/80 dark:hover:bg-slate-800/50"
                      >
                        <td className="px-5 py-3">
                          <p className="font-semibold text-slate-800 dark:text-slate-100">
                            {s.name}
                          </p>
                          <p className="text-xs text-slate-400 dark:text-slate-500">
                            {s.email}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                          {s.rollNo}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                          {s.department}
                        </td>
                        <td
                          className={`px-4 py-3 font-semibold ${
                            s.attendance < 65
                              ? "text-red-600 dark:text-red-400"
                              : s.attendance < 75
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          {s.attendance}%
                        </td>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                          {s.currentCgpa}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              riskBadgeStyle[s.riskLevel] || riskBadgeStyle.Safe
                            }`}
                          >
                            {s.riskLevel}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingStudent(s)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-900/60"
                            >
                              <Pencil size={13} />
                              Edit All Details
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingStudent(s)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100 dark:bg-red-950/60 dark:text-red-400 dark:hover:bg-red-900/60"
                            >
                              <Trash2 size={13} />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* ============================================================ */}
      {/*  TAB 2: FACULTY ROSTER (HIRE / FIRE)                          */}
      {/* ============================================================ */}
      {isFacultyTab && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Faculty Roster (Hire / Fire)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Provision new faculty accounts, edit credentials, or revoke access
              </p>
            </div>
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>

          {/* Hire Faculty Form */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
                <UserPlus size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Hire Faculty (Create Account)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Creates a live faculty login in app_users
                </p>
              </div>
            </div>

            <form
              onSubmit={handleHireFaculty}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
            >
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="Dr. S. Zahoor-ul-Haq"
                  value={newFaculty.name}
                  onChange={(e) =>
                    setNewFaculty({ ...newFaculty, name: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="zahoor.cse@gprec.ac.in"
                  value={newFaculty.email}
                  onChange={(e) =>
                    setNewFaculty({ ...newFaculty, email: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Password
                </label>
                <input
                  type="text"
                  required
                  placeholder="Set password"
                  value={newFaculty.password}
                  onChange={(e) =>
                    setNewFaculty({ ...newFaculty, password: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Department
                </label>
                <input
                  type="text"
                  required
                  placeholder="CSE-D"
                  value={newFaculty.department}
                  onChange={(e) =>
                    setNewFaculty({ ...newFaculty, department: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={hiringFaculty}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
                >
                  {hiringFaculty ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <UserPlus size={15} />
                  )}
                  Hire Faculty
                </button>
              </div>
            </form>
          </div>

          {/* Active Faculty List */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <UserCog size={17} className="text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Active Faculty Accounts ({facultyList.length})
                </h3>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-500">
                <Loader2 size={18} className="animate-spin text-indigo-500" />
                Loading faculty roster from Supabase…
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
                      <th className="px-5 py-3 font-semibold">Faculty Name</th>
                      <th className="px-4 py-3 font-semibold">Email</th>
                      <th className="px-4 py-3 font-semibold">Department</th>
                      <th className="px-5 py-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {facultyList.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-5 py-10 text-center text-slate-400">
                          No faculty accounts found.
                        </td>
                      </tr>
                    )}
                    {facultyList.map((f) => (
                      <tr
                        key={f.id}
                        className="border-b border-slate-100 last:border-0 hover:bg-slate-50 dark:border-slate-800/80 dark:hover:bg-slate-800/50"
                      >
                        <td className="px-5 py-3 font-semibold text-slate-800 dark:text-slate-100">
                          {f.full_name}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {f.email}
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                            {f.department || "CSE"}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingFaculty(f)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                            >
                              <Pencil size={13} />
                              Edit Credentials
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingFaculty(f)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100 dark:bg-red-950/60 dark:text-red-400 dark:hover:bg-red-900/60"
                            >
                              <Trash2 size={13} />
                              Fire / Remove Faculty
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* ============================================================ */}
      {/*  MODALS                                                       */}
      {/* ============================================================ */}
      {showCreateStudent && (
        <CreateStudentModal
          onClose={() => setShowCreateStudent(false)}
          onCreated={notifySuccess}
        />
      )}

      {editingStudent && (
        <EditStudentModal
          student={editingStudent}
          onClose={() => setEditingStudent(null)}
          onSaved={notifySuccess}
        />
      )}

      {deletingStudent && (
        <ConfirmDeleteModal
          title="Delete Student Account"
          description={`Are you sure you want to permanently remove ${deletingStudent.name} (${deletingStudent.rollNo}) and delete their academic records and login credentials?`}
          confirmLabel="Delete Student"
          onCancel={() => setDeletingStudent(null)}
          onConfirm={async () => {
            try {
              await deleteStudentAccount(
                deletingStudent.userId || deletingStudent.id,
                deletingStudent.rollNo
              );
              const removedName = deletingStudent.name;
              setDeletingStudent(null);
              notifySuccess(`Deleted student account for ${removedName}.`);
            } catch (err) {
              setDeletingStudent(null);
              setError(err.message || "Failed to delete student account.");
            }
          }}
        />
      )}

      {editingFaculty && (
        <EditFacultyModal
          faculty={editingFaculty}
          onClose={() => setEditingFaculty(null)}
          onSaved={notifySuccess}
        />
      )}

      {deletingFaculty && (
        <ConfirmDeleteModal
          title="Fire / Remove Faculty"
          description={`Are you sure you want to remove ${deletingFaculty.full_name} (${deletingFaculty.email}) from the faculty roster? They will immediately lose portal access.`}
          confirmLabel="Remove Faculty"
          onCancel={() => setDeletingFaculty(null)}
          onConfirm={async () => {
            try {
              await deleteFacultyAccount(deletingFaculty.id);
              const removedName = deletingFaculty.full_name;
              setDeletingFaculty(null);
              notifySuccess(`Removed ${removedName} from faculty roster.`);
            } catch (err) {
              setDeletingFaculty(null);
              setError(err.message || "Failed to remove faculty account.");
            }
          }}
        />
      )}
    </div>
  );
}
