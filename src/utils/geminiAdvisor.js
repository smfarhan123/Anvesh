const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const PRIMARY_MODEL = "gemini-3.8-flash";
const FALLBACK_MODEL = "gemini-2.5-flash";
const ATTEMPT_TIMEOUT_MS = 15000;
const RETRY_DELAY_MS = 1500;

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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
 * Student-aware offline fallback plan used when no API key is configured
 * or when all Gemini API attempts fail.
 * @param {object} s — student record
 */
export function generateOfflineFallback(s) {
  const weakest = [...s.subjects].sort(
    (a, b) => a.internal1 + a.internal2 - (b.internal1 + b.internal2)
  )[0];

  const attSentence =
    s.attendance < 65
      ? `${s.name}'s overall attendance of ${s.attendance}% is below the 65% statutory minimum — non-condonable detained/debarred territory under JNTUH regulations.`
      : s.attendance < 75
      ? `${s.name}'s attendance of ${s.attendance}% falls in the 65–75% condonation zone, requiring College Academic Committee (CAC) approval for end-semester exams.`
      : `${s.name}'s attendance of ${s.attendance}% meets regular eligibility; the main concern is internal assessment performance.`;

  return {
    vulnerabilityAssessment:
      `${attSentence} ` +
      `Performance in ${weakest.name} (${weakest.code}) is concerning (${weakest.internal1}/40 and ${weakest.internal2}/40), risking the 14/30 CIA threshold.`,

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
 * Parses raw Gemini text output into the normalized recovery plan object.
 * @param {string} raw
 */
export function parseGeminiPlan(raw) {
  const cleaned = raw
    .replace(/```json\s*/gi, "")
    .replace(/```\s*/gi, "")
    .trim();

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
 * Reads a cached recovery plan for the given student from sessionStorage.
 * @param {string} rollNo
 */
function readCachedPlan(rollNo) {
  try {
    const raw = sessionStorage.getItem(`ai_plan_${rollNo}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed?.vulnerabilityAssessment &&
      parsed?.roadmap &&
      parsed?.counselingScript
    ) {
      return parsed;
    }
  } catch {
    // Ignore storage/parse issues
  }
  return null;
}

/**
 * Saves a successful live Gemini plan to sessionStorage.
 * @param {string} rollNo
 * @param {object} plan
 */
function writeCachedPlan(rollNo, plan) {
  try {
    sessionStorage.setItem(`ai_plan_${rollNo}`, JSON.stringify(plan));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Generates an AI recovery plan for a student with sessionStorage caching,
 * thinkingBudget=0 optimization, AbortController timeout/retries,
 * gemini-3.8-flash -> gemini-2.5-flash fallback, and offline fallback.
 *
 * @param {object} student
 * @param {{ forceRegenerate?: boolean, onStatusChange?: (msg: string, isRetrying?: boolean) => void }} [options]
 * @returns {Promise<{ plan: object, source: "cache" | "live" | "fallback" }>}
 */
export async function generateStudentRecoveryPlan(student, options = {}) {
  const { forceRegenerate = false, onStatusChange } = options;

  if (!forceRegenerate) {
    const cached = readCachedPlan(student.rollNo);
    if (cached) {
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

  const payload = {
    contents: [
      {
        role: "user",
        parts: [{ text: buildAdvisorPrompt(student) }],
      },
    ],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 600,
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
    try {
      // If primary failed fast (e.g. 404/400), give backup full retries;
      // if primary hit 503/429, allow 1 retry on backup; if primary timed out, try once.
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
    } catch (fallbackErr) {
      console.error(
        "Gemini API call failed on both models, using offline fallback:",
        fallbackErr
      );
      return { plan: generateOfflineFallback(student), source: "fallback" };
    }
  }

  const text = json?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  if (!text) {
    console.error("Empty Gemini response, using offline fallback.");
    return { plan: generateOfflineFallback(student), source: "fallback" };
  }

  const plan = parseGeminiPlan(text);
  writeCachedPlan(student.rollNo, plan);
  return { plan, source: "live" };
}
