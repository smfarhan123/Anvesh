const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const PRIMARY_MODEL = "gemini-3.8-flash";
const FALLBACK_MODEL = "gemini-2.5-flash";
const ATTEMPT_TIMEOUT_MS = 15000;
const RETRY_DELAY_MS = 1500;

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function stripCodeFences(raw) {
  return raw.replace(/```json\s*/gi, "").replace(/```\s*/gi, "").trim();
}

function getWeakestSubject(student) {
  const subjects = student?.subjects || [];
  if (subjects.length === 0) {
    return { code: "CST202", name: "Core Theory", internal1: 18, internal2: 20 };
  }
  return [...subjects].sort((a, b) => {
    const a1 = Number(a.internal1 ?? a.s1 ?? 0);
    const a2 = Number(a.internal2 ?? a.s2 ?? 0);
    const b1 = Number(b.internal1 ?? b.s1 ?? 0);
    const b2 = Number(b.internal2 ?? b.s2 ?? 0);
    return a1 + a2 - (b1 + b2);
  })[0];
}

/**
 * Builds a concise Scheme 2023 recovery prompt (under 250 words total).
 * @param {object} s — student record
 * @returns {string}
 */
export function buildAdvisorPrompt(s) {
  return (
    `You are an empathetic college academic counselor at GPREC following B.Tech Scheme 2023.\n` +
    `Student: ${s.name} (Section: ${s.section}, Mentor: ${s.mentor || "N/A"})\n` +
    `Overall Attendance: ${s.attendance}% | Current CGPA: ${s.currentCgpa}\n` +
    `Academic Flags: ${s.flags?.join("; ") || "None"}\n` +
    `Subjects (Internal 1 & 2 out of 40, Quizzes out of 10): ${JSON.stringify(s.subjects)}\n\n` +
    `Be concise: keep the entire response under 250 words total across all 3 sections.\n` +
    `1. vulnerabilityAssessment: 2 crisp sentences on primary risks (condonation/detention or weak CIA subjects).\n` +
    `2. roadmap: week1, week2, week3 — 1–2 short actionable sentences each.\n` +
    `3. counselingScript: 2 supportive, non-intimidating sentences for the mentor's 1-on-1 talk.\n\n` +
    `Return ONLY valid JSON (no markdown fences) with this exact schema:\n` +
    `{"vulnerabilityAssessment":"...","roadmap":{"week1":"...","week2":"...","week3":"..."},"counselingScript":"..."}`
  );
}

/**
 * Builds a concise prompt for the Student Portal AI Recovery Plan tab,
 * generating a personalized mentor note plus 3 weekly goals & checklists.
 */
export function buildStudentChecklistPrompt(s) {
  return (
    `You are an empathetic GPREC faculty mentor guiding ${s.name} (${s.rollNo}, ${s.section || s.department || "CSE-D"}) under B.Tech Scheme 2023.\n` +
    `Overall Attendance: ${s.attendance}% | Current CGPA: ${s.currentCgpa} | Risk: ${s.riskLevel}\n` +
    `Academic Flags: ${s.flags?.join("; ") || "None"}\n` +
    `Subjects (s1, s2 out of 40; quiz out of 10; attendance %): ${JSON.stringify(s.subjects)}\n\n` +
    `Keep the entire JSON concise (under 230 words total). Personalize every field to the student's actual attendance and weakest subjects.\n` +
    `- counselingNote: 2-3 warm, encouraging first-person mentor sentences addressing ${s.name} directly.\n` +
    `- weeks: array of exactly 3 objects for Week 1, Week 2, Week 3. Each object has:\n` +
    `  * title: short 3-5 word phase title\n` +
    `  * priority: "Critical" (week 1), "High" (week 2), or "Essential" (week 3)\n` +
    `  * summary: 1-2 crisp sentences describing that week's academic & attendance focus\n` +
    `  * tasks: array of 2 concrete, short checklist items (each under 12 words) naming specific courses or targets when relevant.\n\n` +
    `Return ONLY valid JSON (no markdown fences) with this exact schema:\n` +
    `{"counselingNote":"...","weeks":[{"title":"...","priority":"Critical","summary":"...","tasks":["...","..."]},{"title":"...","priority":"High","summary":"...","tasks":["...","..."]},{"title":"...","priority":"Essential","summary":"...","tasks":["...","..."]}]}`
  );
}

/**
 * Student-aware offline fallback plan used when no API key is configured
 * or when all Gemini API attempts fail (Faculty Advisor modal & tab).
 * @param {object} s — student record
 */
export function generateOfflineFallback(s) {
  const weakest = getWeakestSubject(s);
  const s1 = weakest.internal1 ?? weakest.s1 ?? 0;
  const s2 = weakest.internal2 ?? weakest.s2 ?? 0;

  const attSentence =
    s.attendance < 65
      ? `${s.name}'s overall attendance of ${s.attendance}% is below the 65% statutory minimum — non-condonable detained/debarred territory under JNTUH regulations.`
      : s.attendance < 75
      ? `${s.name}'s attendance of ${s.attendance}% falls in the 65–75% condonation zone, requiring College Academic Committee (CAC) approval for end-semester exams.`
      : `${s.name}'s attendance of ${s.attendance}% meets regular eligibility; the main concern is internal assessment performance.`;

  return {
    vulnerabilityAssessment:
      `${attSentence} ` +
      `Performance in ${weakest.name} (${weakest.code}) is concerning (${s1}/40 and ${s2}/40), risking the 14/30 CIA threshold.`,

    roadmap: {
      week1:
        `Attend 100% of scheduled classes, start daily 45-minute revision of ${weakest.name} fundamentals, and meet mentor ${s.mentor || "faculty advisor"}.`,
      week2:
        `Complete practice problem sets for ${weakest.name} and subjects below 15/30 CIA; attend peer-tutoring or remedial sessions.`,
      week3:
        `Take timed self-assessment mock tests, review weak topics with your mentor, and submit all pending lab records or assignments.`,
    },

    counselingScript:
      `"${s.name}, I've reviewed your progress and want us to work together to get you back on strong footing. ` +
      `With focused effort over the next three weeks, we can turn this around — let's build a realistic plan together."`,
  };
}

/**
 * Student-aware offline fallback for the Student Portal AI Recovery Plan tab.
 * @param {object} s — student record
 */
export function generateStudentChecklistFallback(s) {
  const weakest = getWeakestSubject(s);
  const attFocus =
    s.attendance < 65
      ? `getting your attendance (${s.attendance}%) back above the 65% threshold immediately`
      : s.attendance < 75
      ? `pushing your attendance (${s.attendance}%) safely toward the 75% regular threshold`
      : `maintaining your ${s.attendance}% attendance while boosting internal scores`;

  return {
    counselingNote:
      `${s.name}, our priority is ${attFocus} and strengthening concepts in ${weakest.name} (${weakest.code}). ` +
      `Follow this 3-week targeted roadmap consistently, attend scheduled remedial sessions, and check in with your faculty advisor every Friday.`,
    weeks: [
      {
        title: "Foundation & Mandatory Attendance",
        priority: "Critical",
        summary: `Attend 100% of scheduled lectures without exception${
          s.attendance < 75
            ? " and initiate CAC condonation documentation if required"
            : ""
        }. Dedicate 45 minutes daily to ${weakest.name} (${weakest.code}) fundamentals.`,
        tasks: [
          "Attend all scheduled lectures without missing any session",
          `Review core ${weakest.code} units and meet your faculty mentor`,
        ],
      },
      {
        title: "Problem Solving & Remedial Sessions",
        priority: "High",
        summary: `Complete targeted problem sets for ${weakest.name} and any subject trending below 15/30 CIA. Join peer-study groups and faculty remedial tutorials.`,
        tasks: [
          `Complete 2 timed practice sets for ${weakest.code}`,
          "Attend department remedial tutoring session",
        ],
      },
      {
        title: "Self-Assessment & End-Sem Prep",
        priority: "Essential",
        summary:
          "Take full-length timed mock papers under exam conditions to lock in your End-Semester target (minimum 25/70 and 40/100 combined aggregate).",
        tasks: [
          "Complete one timed mock paper for every course",
          "Review weak topics with your faculty advisor before exams",
        ],
      },
    ],
  };
}

/**
 * Parses raw Gemini text output into the normalized recovery plan object.
 * @param {string} raw
 */
export function parseGeminiPlan(raw) {
  const cleaned = stripCodeFences(raw);

  try {
    const obj = JSON.parse(cleaned);
    const vulnerabilityAssessment =
      obj.vulnerabilityAssessment || obj.vulnerability;
    const counselingScript = obj.counselingScript || obj.counseling;

    if (vulnerabilityAssessment && obj.roadmap && counselingScript) {
      return {
        vulnerabilityAssessment,
        roadmap: {
          week1: obj.roadmap.week1 || "",
          week2: obj.roadmap.week2 || "",
          week3: obj.roadmap.week3 || "",
        },
        counselingScript,
      };
    }
  } catch {
    // Fall through to regex extraction for slightly malformed JSON
  }

  const grab = (key) => {
    const m = cleaned.match(
      new RegExp(`"${key}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"`, "s")
    );
    return m?.[1]?.replace(/\\"/g, '"').replace(/\\n/g, "\n") || null;
  };

  return {
    vulnerabilityAssessment:
      grab("vulnerabilityAssessment") ||
      grab("vulnerability") ||
      "Unable to parse vulnerability assessment from the AI response.",
    roadmap: {
      week1: grab("week1") || "Focus on attendance recovery and subject fundamentals.",
      week2: grab("week2") || "Practice problem sets and attend remedial sessions.",
      week3: grab("week3") || "Self-assessment mock tests and mentor review.",
    },
    counselingScript:
      grab("counselingScript") ||
      grab("counseling") ||
      "Schedule a supportive 1-on-1 meeting to discuss a realistic recovery plan.",
  };
}

/**
 * Parses raw Gemini text into the Student Portal checklist plan structure.
 * @param {string} raw
 * @param {object} student
 */
export function parseStudentChecklistPlan(raw, student) {
  const cleaned = stripCodeFences(raw);
  const fallback = generateStudentChecklistFallback(student);

  try {
    const obj = JSON.parse(cleaned);
    if (obj?.counselingNote && Array.isArray(obj.weeks) && obj.weeks.length > 0) {
      const normalizedWeeks = [0, 1, 2].map((idx) => {
        const w = obj.weeks[idx] || fallback.weeks[idx];
        const fb = fallback.weeks[idx];
        const tasks = Array.isArray(w.tasks) && w.tasks.length > 0
          ? w.tasks.map((t) => String(t).trim()).filter(Boolean)
          : fb.tasks;
        return {
          title: String(w.title || fb.title).trim(),
          priority: String(w.priority || fb.priority).trim(),
          summary: String(w.summary || fb.summary).trim(),
          tasks,
        };
      });

      return {
        counselingNote: String(obj.counselingNote).trim(),
        weeks: normalizedWeeks,
      };
    }
  } catch {
    // Fall back to student-aware template if malformed
  }

  return fallback;
}

/**
 * Executes a Gemini API POST request with a 15-second AbortController timeout
 * per attempt and automatic retries on HTTP 503, HTTP 429, or request timeout.
 *
 * @param {string} endpoint
 * @param {object} payload
 * @param {number} [retries=2]
 * @param {(status: string, isRetrying?: boolean) => void} [onStatusChange]
 * @returns {Promise<object>} Parsed Gemini JSON response
 */
export async function fetchGeminiWithRetry(
  endpoint,
  payload,
  retries = 2,
  onStatusChange
) {
  let lastError;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), ATTEMPT_TIMEOUT_MS);

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (res.ok) {
        return await res.json();
      }

      let errorData = null;
      try {
        errorData = await res.json();
      } catch {
        // Ignore non-JSON error bodies
      }

      const err = new Error(`HTTP ${res.status}`);
      err.status = res.status;
      err.details = errorData;
      lastError = err;

      const isRetryableStatus = res.status === 503 || res.status === 429;
      if (isRetryableStatus && attempt < retries) {
        onStatusChange?.("Server busy, retrying automatically...", true);
        await delay(RETRY_DELAY_MS);
        continue;
      }

      throw err;
    } catch (err) {
      const isTimeout = err.name === "AbortError";
      const isRetryableStatus = err.status === 503 || err.status === 429;
      lastError = isTimeout ? new Error("Request timed out after 15s") : err;
      if (isTimeout) lastError.isTimeout = true;

      if ((isTimeout || isRetryableStatus) && attempt < retries) {
        onStatusChange?.(
          isTimeout
            ? "Request timed out, retrying automatically..."
            : "Server busy, retrying automatically...",
          true
        );
        await delay(RETRY_DELAY_MS);
        continue;
      }

      throw lastError;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw lastError;
}

/**
 * Shared Gemini invocation pipeline with thinkingBudget=0, primary -> fallback
 * model switching, and retry status updates.
 */
async function callGeminiText(
  promptText,
  { temperature = 0.7, maxOutputTokens = 600, onStatusChange } = {}
) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY || "";
  if (!apiKey) return null;

  const payload = {
    contents: [
      {
        role: "user",
        parts: [{ text: promptText }],
      },
    ],
    generationConfig: {
      temperature,
      maxOutputTokens,
      thinkingConfig: { thinkingBudget: 0 },
    },
  };

  const primaryEndpoint = `${GEMINI_BASE_URL}/${PRIMARY_MODEL}:generateContent?key=${apiKey}`;
  const fallbackEndpoint = `${GEMINI_BASE_URL}/${FALLBACK_MODEL}:generateContent?key=${apiKey}`;

  let json;
  try {
    json = await fetchGeminiWithRetry(
      primaryEndpoint,
      payload,
      2,
      onStatusChange
    );
  } catch (primaryErr) {
    console.warn(
      `Primary model (${PRIMARY_MODEL}) failed, falling back to ${FALLBACK_MODEL}:`,
      primaryErr
    );
    onStatusChange?.("Server busy, retrying with backup model...", true);
    const backupRetries = primaryErr.isTimeout
      ? 0
      : primaryErr.status === 503 || primaryErr.status === 429
      ? 1
      : 2;
    json = await fetchGeminiWithRetry(
      fallbackEndpoint,
      payload,
      backupRetries,
      onStatusChange
    );
  }

  return json?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
}

function readSessionJson(key) {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeSessionJson(key, value) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Generates an AI recovery plan for a student (Faculty Advisor modal & tab).
 */
export async function generateStudentRecoveryPlan(student, options = {}) {
  const { forceRegenerate = false, onStatusChange } = options;
  const cacheKey = `ai_plan_${student.rollNo}`;

  if (!forceRegenerate) {
    const cached = readSessionJson(cacheKey);
    if (
      cached?.vulnerabilityAssessment &&
      cached?.roadmap &&
      cached?.counselingScript
    ) {
      return { plan: cached, source: "cache" };
    }
  }

  const apiKey = import.meta.env.VITE_GEMINI_API_KEY || "";
  if (!apiKey) {
    onStatusChange?.("Generating offline recovery plan...", false);
    await delay(400);
    return { plan: generateOfflineFallback(student), source: "fallback" };
  }

  onStatusChange?.("Generating AI Recovery Plan...", false);

  try {
    const text = await callGeminiText(buildAdvisorPrompt(student), {
      temperature: forceRegenerate ? 0.85 : 0.7,
      maxOutputTokens: 600,
      onStatusChange,
    });
    if (!text) throw new Error("Empty Gemini response");

    const plan = parseGeminiPlan(text);
    writeSessionJson(cacheKey, plan);
    return { plan, source: "live" };
  } catch (err) {
    console.error("Gemini API call failed, using offline fallback:", err);
    return { plan: generateOfflineFallback(student), source: "fallback" };
  }
}

/**
 * Generates a personalized Mentor Counseling Note + 3-Week Checklist plan
 * for the Student Portal AI Recovery Plan tab.
 */
export async function generateStudentChecklistPlan(student, options = {}) {
  const { forceRegenerate = false, onStatusChange } = options;
  const cacheKey = `ai_student_plan_${student.rollNo}`;

  if (!forceRegenerate) {
    const cached = readSessionJson(cacheKey);
    if (cached?.counselingNote && Array.isArray(cached?.weeks)) {
      return { plan: cached, source: "cache" };
    }
  }

  const apiKey = import.meta.env.VITE_GEMINI_API_KEY || "";
  if (!apiKey) {
    onStatusChange?.("Generating offline recovery plan...", false);
    await delay(400);
    return { plan: generateStudentChecklistFallback(student), source: "fallback" };
  }

  onStatusChange?.("Generating AI Recovery Plan...", false);

  try {
    const text = await callGeminiText(buildStudentChecklistPrompt(student), {
      temperature: forceRegenerate ? 0.85 : 0.7,
      maxOutputTokens: 750,
      onStatusChange,
    });
    if (!text) throw new Error("Empty Gemini response");

    const plan = parseStudentChecklistPlan(text, student);
    writeSessionJson(cacheKey, plan);
    return { plan, source: "live" };
  } catch (err) {
    console.error("Student AI plan generation failed, using offline fallback:", err);
    return { plan: generateStudentChecklistFallback(student), source: "fallback" };
  }
}
