import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  X,
  Sparkles,
  Copy,
  Check,
  BellRing,
  Loader2,
  ShieldAlert,
  CalendarRange,
  MessageSquareHeart,
  RotateCw,
} from "lucide-react";
import { generateStudentRecoveryPlan } from "../utils/geminiAdvisor";

/* ================================================================== */
/*  COMPONENT                                                          */
/* ================================================================== */
export default function AIAdvisorModal({ student, onClose }) {
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState("Generating AI Recovery Plan...");
  const [isRetrying, setIsRetrying] = useState(false);
  const [planData, setPlanData] = useState(null);
  const [copied, setCopied] = useState(false);
  const [alertSent, setAlertSent] = useState(false);
  const requestIdRef = useRef(0);

  /* ---- Generate / fetch plan ---- */
  const generatePlan = useCallback(
    async (forceRegenerate = false) => {
      if (!student) return;
      const reqId = ++requestIdRef.current;

      setLoading(true);
      setPlanData(null);
      setStatusMessage("Generating AI Recovery Plan...");
      setIsRetrying(false);

      const { plan } = await generateStudentRecoveryPlan(student, {
        forceRegenerate,
        onStatusChange: (msg, retrying) => {
          if (requestIdRef.current !== reqId) return;
          setStatusMessage(msg);
          setIsRetrying(Boolean(retrying));
        },
      });

      if (requestIdRef.current !== reqId) return;
      setPlanData(plan);
      setLoading(false);
      setIsRetrying(false);
    },
    [student]
  );

  useEffect(() => {
    if (student) generatePlan(false);
    return () => {
      requestIdRef.current += 1;
    };
  }, [student, generatePlan]);

  if (!student) return null;

  /* ---- Actions ---- */
  const handleCopy = async () => {
    if (!planData?.counselingScript) return;
    try {
      await navigator.clipboard.writeText(planData.counselingScript);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleAlert = () => {
    setAlertSent(true);
    setTimeout(() => setAlertSent(false), 3000);
  };

  /* ================================================================ */
  /*  RENDER                                                           */
  /* ================================================================ */
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl transition-colors duration-200 dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ---- Close ---- */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-200"
          aria-label="Close"
        >
          <X size={18} />
        </button>

        {/* ========== HEADER ========== */}
        <div className="mb-6 flex items-start gap-3 pr-8">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md">
            <Sparkles size={20} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              AI Academic Intervention Engine
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Personalized recovery strategy for{" "}
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {student.name}
              </span>{" "}
              ({student.rollNo})
            </p>
          </div>
        </div>

        {/* ---- Green alert banner (simulated dispatch) ---- */}
        {alertSent && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-400">
            <BellRing size={16} className="shrink-0" />
            Alert dispatched to student portal &amp; mentor desk
          </div>
        )}

        {/* ========== BODY ========== */}
        {loading ? (
          /* ---------- Loading skeleton ---------- */
          <div className="flex flex-col items-center justify-center py-16">
            <Loader2
              size={36}
              className={`animate-spin ${
                isRetrying ? "text-amber-500" : "text-indigo-500"
              }`}
            />
            <p
              className={`mt-4 text-center text-sm font-semibold ${
                isRetrying
                  ? "text-amber-600 dark:text-amber-400"
                  : "text-slate-700 dark:text-slate-200"
              }`}
            >
              {statusMessage}
            </p>
            <p className="mt-1 text-center text-xs text-slate-500 dark:text-slate-400">
              Analyzing Scheme 2023 CIA marks trajectory and attendance buffer
            </p>
            <div className="mt-6 w-full max-w-md space-y-3">
              <div className="h-4 w-full animate-pulse rounded-full bg-slate-200 dark:bg-slate-700" />
              <div className="h-4 w-5/6 animate-pulse rounded-full bg-slate-200 dark:bg-slate-700" />
              <div className="h-4 w-4/6 animate-pulse rounded-full bg-slate-200 dark:bg-slate-700" />
            </div>
          </div>
        ) : (
          planData && (
            <div className="space-y-4">
              {/* ---- 1. Vulnerability Assessment (Amber) ---- */}
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/40">
                <div className="mb-2 flex items-center gap-2">
                  <ShieldAlert size={18} className="text-amber-600 dark:text-amber-400" />
                  <h4 className="text-sm font-bold text-amber-800 dark:text-amber-200">
                    Vulnerability Assessment
                  </h4>
                </div>
                <p className="text-sm leading-relaxed text-amber-700 dark:text-amber-300">
                  {planData.vulnerabilityAssessment}
                </p>
              </div>

              {/* ---- 2. 3-Week Roadmap (Indigo) ---- */}
              <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/40">
                <div className="mb-3 flex items-center gap-2">
                  <CalendarRange size={18} className="text-indigo-600 dark:text-indigo-400" />
                  <h4 className="text-sm font-bold text-indigo-800 dark:text-indigo-200">
                    3-Week Targeted Roadmap
                  </h4>
                </div>
                <div className="space-y-3">
                  {[
                    { tag: "Week 1", body: planData.roadmap.week1 },
                    { tag: "Week 2", body: planData.roadmap.week2 },
                    { tag: "Week 3", body: planData.roadmap.week3 },
                  ].map(({ tag, body }) => (
                    <div key={tag} className="flex gap-3">
                      <span className="mt-0.5 inline-flex h-fit shrink-0 rounded-md bg-indigo-600 px-2 py-0.5 text-[11px] font-bold leading-snug text-white">
                        {tag}
                      </span>
                      <p className="text-sm leading-relaxed text-indigo-700 dark:text-indigo-300">
                        {body}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* ---- 3. Faculty Counseling Script (Teal) ---- */}
              <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 dark:border-teal-900/60 dark:bg-teal-950/40">
                <div className="mb-2 flex items-center gap-2">
                  <MessageSquareHeart size={18} className="text-teal-600 dark:text-teal-400" />
                  <h4 className="text-sm font-bold text-teal-800 dark:text-teal-200">
                    Faculty Counseling Script
                  </h4>
                </div>
                <p className="text-sm italic leading-relaxed text-teal-700 dark:text-teal-300">
                  {planData.counselingScript}
                </p>
              </div>
            </div>
          )
        )}

        {/* ========== FOOTER ========== */}
        {!loading && planData && (
          <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            {/* Copy counseling script */}
            <button
              onClick={handleCopy}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-all ${
                copied
                  ? "border border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              }`}
            >
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? "Copied!" : "Copy Counseling Script"}
            </button>

            {/* Simulate alert */}
            <button
              onClick={handleAlert}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <BellRing size={15} />
              Simulate Alert
            </button>

            {/* Regenerate */}
            <button
              onClick={() => generatePlan(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <RotateCw size={15} />
              Regenerate
            </button>

            {/* Close */}
            <button
              onClick={onClose}
              className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
