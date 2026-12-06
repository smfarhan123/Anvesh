import { supabase } from "./supabase";
import { calculateTheoryInternal } from "../utils/scheme2023";

/* ------------------------------------------------------------------ */
/*  Canonical Scheme 2023 CSE-D Subjects                               */
/* ------------------------------------------------------------------ */
export const DEFAULT_SUBJECT_TEMPLATES = [
  { code: "CST201", name: "Discrete Mathematics & Graph Theory" },
  { code: "CST202", name: "Advanced Data Structures & Algorithms" },
  { code: "CST203", name: "Digital Logic & Computer Organization" },
  { code: "HST201", name: "Managerial Economics & Financial Analysis" },
];

export function createDefaultSubjects(baseAttendance = 75) {
  const att = Number(baseAttendance) || 75;
  return DEFAULT_SUBJECT_TEMPLATES.map((tpl) => ({
    code: tpl.code,
    name: tpl.name,
    attendance: att,
    s1: 30,
    s2: 30,
    quiz: 8,
  }));
}

/**
 * Normalizes a subject entry from student_records.subjects so components
 * can read either `{ s1, s2, quiz }` or `{ internal1, internal2, quiz1, quiz2 }`.
 */
export function normalizeSubject(sub) {
  const s1 = Number(sub.s1 ?? sub.internal1 ?? 0);
  const s2 = Number(sub.s2 ?? sub.internal2 ?? 0);
  const quiz = Number(
    sub.quiz ??
      (sub.quiz1 !== undefined || sub.quiz2 !== undefined
        ? (Number(sub.quiz1 ?? 0) + Number(sub.quiz2 ?? 0)) / 2
        : 0)
  );
  return {
    code: sub.code,
    name: sub.name,
    attendance: Number(sub.attendance ?? 0),
    s1,
    s2,
    quiz,
    internal1: s1,
    internal2: s2,
    quiz1: quiz,
    quiz2: quiz,
  };
}

/**
 * Derives early-warning indicator flags from live attendance and CIA scores.
 */
export function deriveAcademicFlags(attendance, subjects) {
  const flags = [];
  if (attendance < 65) {
    flags.push(
      `CRITICAL: Attendance (${attendance}%) below statutory 65% limit — Non-condonable detention`
    );
  } else if (attendance < 75) {
    flags.push(
      `Attendance shortage (${attendance}%) — Requires CAC Condonation (65%–74.9%)`
    );
  }

  for (const sub of subjects) {
    if (sub.attendance < 65) {
      flags.push(`${sub.code} (${sub.name}) attendance critically low (${sub.attendance}%)`);
    } else if (sub.attendance < 75) {
      flags.push(`${sub.code} subject attendance borderline (${sub.attendance}%)`);
    }

    try {
      const cia = calculateTheoryInternal(sub);
      if (cia.totalCIA30 < 14) {
        flags.push(
          `Low CIA aggregate in ${sub.code} (${cia.totalCIA30}/30 — below 14/30 threshold)`
        );
      }
    } catch {
      // Ignore validation edge cases when computing advisory flags
    }

    if (sub.s2 < sub.s1 && sub.s1 - sub.s2 >= 5) {
      flags.push(
        `Sessional decline in ${sub.code} (${sub.s1} → ${sub.s2} marks)`
      );
    }
  }

  return flags;
}

/**
 * Merges an `app_users` student row with its matching `student_records` row
 * into the unified UI student object.
 */
export function normalizeStudentRecord(userRow, recordRow, { includePassword = false } = {}) {
  const rollNo = userRow?.roll_no || recordRow?.roll_no || "";
  const rawSubjects =
    Array.isArray(recordRow?.subjects) && recordRow.subjects.length > 0
      ? recordRow.subjects
      : createDefaultSubjects(recordRow?.attendance ?? 75);

  const subjects = rawSubjects.map(normalizeSubject);
  const attendance = Number(recordRow?.attendance ?? 0);
  const currentCgpa = Number(recordRow?.cgpa ?? 0);
  const riskLevel = recordRow?.risk_level || "Safe";

  const normalized = {
    id: userRow?.id || rollNo,
    userId: userRow?.id || null,
    name: userRow?.full_name || rollNo,
    email: userRow?.email || "",
    rollNo,
    section: userRow?.department || "CSE-D",
    department: userRow?.department || "CSE-D",
    attendance,
    currentCgpa,
    riskLevel,
    subjects,
    flags: deriveAcademicFlags(attendance, subjects),
    createdAt: userRow?.created_at || null,
  };

  if (includePassword && userRow) {
    normalized.password = userRow.password || "";
  }

  return normalized;
}

/* ------------------------------------------------------------------ */
/*  Authentication                                                     */
/* ------------------------------------------------------------------ */
export async function authenticateAppUser({ email, password, role }) {
  const cleanEmail = (email || "").trim().toLowerCase();
  if (!cleanEmail || !password) {
    return { user: null, error: "Please enter both email and password." };
  }

  const { data, error } = await supabase
    .from("app_users")
    .select("*")
    .ilike("email", cleanEmail)
    .eq("password", password)
    .eq("role", role)
    .maybeSingle();

  if (error) {
    console.error("Supabase auth query error:", error);
    return { user: null, error: "Unable to verify credentials. Please try again." };
  }

  if (!data) {
    return {
      user: null,
      error: "Invalid credentials or unauthorized portal for this account.",
    };
  }

  // Strip password before returning session user
  const { password: _pw, ...safeUser } = data;
  return { user: safeUser, error: null };
}

/* ------------------------------------------------------------------ */
/*  Read queries (Faculty, Student, Admin)                             */
/* ------------------------------------------------------------------ */
export async function fetchAllStudentsWithRecords({ includePasswords = false } = {}) {
  const [{ data: users, error: usersErr }, { data: records, error: recordsErr }] =
    await Promise.all([
      supabase
        .from("app_users")
        .select("*")
        .eq("role", "student")
        .order("roll_no", { ascending: true }),
      supabase.from("student_records").select("*"),
    ]);

  if (usersErr) throw usersErr;
  if (recordsErr) throw recordsErr;

  const recordMap = new Map(
    (records || []).map((rec) => [String(rec.roll_no).toUpperCase(), rec])
  );

  return (users || []).map((u) => {
    const rec = recordMap.get(String(u.roll_no || "").toUpperCase());
    return normalizeStudentRecord(u, rec, { includePassword: includePasswords });
  });
}

export async function fetchSingleStudentRecord(rollNo) {
  if (!rollNo) return null;
  const cleanRoll = String(rollNo).trim().toUpperCase();

  const [{ data: userRow, error: userErr }, { data: recordRow, error: recErr }] =
    await Promise.all([
      supabase
        .from("app_users")
        .select("*")
        .eq("role", "student")
        .ilike("roll_no", cleanRoll)
        .maybeSingle(),
      supabase
        .from("student_records")
        .select("*")
        .ilike("roll_no", cleanRoll)
        .maybeSingle(),
    ]);

  if (userErr) throw userErr;
  if (recErr) throw recErr;
  if (!userRow && !recordRow) return null;

  return normalizeStudentRecord(userRow, recordRow);
}

export async function fetchFacultyRoster() {
  const { data, error } = await supabase
    .from("app_users")
    .select("*")
    .eq("role", "faculty")
    .order("created_at", { ascending: true });

  if (error) throw error;
  return data || [];
}

/* ------------------------------------------------------------------ */
/*  Admin CRUD: Students                                               */
/* ------------------------------------------------------------------ */
export async function createStudentAccount(payload) {
  const rollNo = String(payload.rollNo).trim().toUpperCase();
  const email = String(payload.email).trim().toLowerCase();
  const fullName = String(payload.name).trim();
  const department = String(payload.department || "CSE-D").trim();
  const attendance = Number(payload.attendance);
  const cgpa = Number(payload.currentCgpa);
  const riskLevel = payload.riskLevel || "Safe";
  const subjects = createDefaultSubjects(attendance);

  const { data: createdUser, error: userErr } = await supabase
    .from("app_users")
    .insert({
      email,
      password: payload.password,
      role: "student",
      full_name: fullName,
      roll_no: rollNo,
      department,
    })
    .select("*")
    .single();

  if (userErr) throw userErr;

  const { error: recErr } = await supabase.from("student_records").insert({
    roll_no: rollNo,
    attendance,
    cgpa,
    risk_level: riskLevel,
    subjects,
  });

  if (recErr) {
    // Roll back user creation if student_records insert fails
    await supabase.from("app_users").delete().eq("id", createdUser.id);
    throw recErr;
  }

  return createdUser;
}

export async function updateStudentAccountAndRecord({
  userId,
  originalRollNo,
  name,
  rollNo,
  email,
  password,
  department,
  attendance,
  currentCgpa,
  riskLevel,
  subjects,
}) {
  const nextRoll = String(rollNo).trim().toUpperCase();
  const prevRoll = String(originalRollNo).trim().toUpperCase();
  const cleanEmail = String(email).trim().toLowerCase();

  const dbSubjects = subjects.map((s) => ({
    code: s.code,
    name: s.name,
    attendance: Number(s.attendance),
    s1: Number(s.s1),
    s2: Number(s.s2),
    quiz: Number(s.quiz),
  }));

  const userUpdate = {
    full_name: String(name).trim(),
    roll_no: nextRoll,
    email: cleanEmail,
    department: String(department || "CSE-D").trim(),
  };
  if (password !== undefined && password !== "") {
    userUpdate.password = password;
  }

  const recordPayload = {
    roll_no: nextRoll,
    attendance: Number(attendance),
    cgpa: Number(currentCgpa),
    risk_level: riskLevel,
    subjects: dbSubjects,
  };

  if (nextRoll !== prevRoll) {
    // Update app_users first, then upsert/recreate student_records safely if needed
    const { error: userErr } = await supabase
      .from("app_users")
      .update(userUpdate)
      .eq("id", userId);
    if (userErr) throw userErr;

    const { data: existingNew } = await supabase
      .from("student_records")
      .select("roll_no")
      .eq("roll_no", nextRoll)
      .maybeSingle();

    if (existingNew) {
      const { error: updRecErr } = await supabase
        .from("student_records")
        .update(recordPayload)
        .eq("roll_no", nextRoll);
      if (updRecErr) throw updRecErr;
    } else {
      const { error: insRecErr } = await supabase
        .from("student_records")
        .insert(recordPayload);
      if (insRecErr) throw insRecErr;
      await supabase.from("student_records").delete().eq("roll_no", prevRoll);
    }
    return;
  }

  const { error: userErr } = await supabase
    .from("app_users")
    .update(userUpdate)
    .eq("id", userId);
  if (userErr) throw userErr;

  const { data: existingRec } = await supabase
    .from("student_records")
    .select("roll_no")
    .eq("roll_no", nextRoll)
    .maybeSingle();

  if (existingRec) {
    const { error: recErr } = await supabase
      .from("student_records")
      .update({
        attendance: recordPayload.attendance,
        cgpa: recordPayload.cgpa,
        risk_level: recordPayload.risk_level,
        subjects: recordPayload.subjects,
      })
      .eq("roll_no", nextRoll);
    if (recErr) throw recErr;
  } else {
    const { error: recErr } = await supabase
      .from("student_records")
      .insert(recordPayload);
    if (recErr) throw recErr;
  }
}

export async function deleteStudentAccount(userId, rollNo) {
  if (rollNo) {
    const { error: recErr } = await supabase
      .from("student_records")
      .delete()
      .eq("roll_no", String(rollNo).trim().toUpperCase());
    if (recErr) throw recErr;
  }

  const { error: userErr } = await supabase
    .from("app_users")
    .delete()
    .eq("id", userId);
  if (userErr) throw userErr;
}

/* ------------------------------------------------------------------ */
/*  Admin CRUD: Faculty                                                */
/* ------------------------------------------------------------------ */
export async function createFacultyAccount({ name, email, password, department }) {
  const { data, error } = await supabase
    .from("app_users")
    .insert({
      full_name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      password,
      role: "faculty",
      roll_no: null,
      department: String(department || "CSE-D").trim(),
    })
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

export async function updateFacultyAccount({ id, name, email, password, department }) {
  const updates = {
    full_name: String(name).trim(),
    email: String(email).trim().toLowerCase(),
    department: String(department || "CSE-D").trim(),
  };
  if (password !== undefined && password !== "") {
    updates.password = password;
  }

  const { data, error } = await supabase
    .from("app_users")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

export async function deleteFacultyAccount(id) {
  const { error } = await supabase.from("app_users").delete().eq("id", id);
  if (error) throw error;
}
