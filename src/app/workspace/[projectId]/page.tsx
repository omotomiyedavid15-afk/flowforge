"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import Sidebar from "@/components/layout/Sidebar";
import AnnotationCanvas, { type Annotation as CanvasAnnotation } from "@/components/canvas/AnnotationCanvas";
import Button from "@/components/ui/Button";
import ExportModal from "@/components/ui/ExportModal";
import ShareModal from "@/components/ui/ShareModal";

// ── Types ─────────────────────────────────────────────────────────────────────

interface AnnotationDetail {
  id: number;
  type: "button" | "input" | "nav" | "text";
  label: string;
  color: string;
  interaction: string;
  validation: string;
  errorState: string;
  successState: string;
  devNotes: string;
  aiGenerated: boolean;
}

const TYPE_COLORS: Record<string, { color: string; bgColor: string }> = {
  button: { color: "#3b82f6", bgColor: "rgba(59,130,246,0.08)" },
  input:  { color: "#a855f7", bgColor: "rgba(168,85,247,0.08)" },
  nav:    { color: "#22c55e", bgColor: "rgba(34,197,94,0.08)"  },
  text:   { color: "#f97316", bgColor: "rgba(249,115,22,0.08)"  },
};

// ── Initial data ──────────────────────────────────────────────────────────────

const INITIAL_CANVAS_ANNOTATIONS: CanvasAnnotation[] = [
  { id: 1, type: "button", label: "Primary CTA",    color: "#3b82f6", bgColor: "rgba(59,130,246,0.08)",  top: 71, left: 8, width: 84, height: 8 },
  { id: 2, type: "input",  label: "Email field",    color: "#a855f7", bgColor: "rgba(168,85,247,0.08)", top: 49, left: 8, width: 84, height: 9 },
  { id: 3, type: "input",  label: "Password field", color: "#a855f7", bgColor: "rgba(168,85,247,0.08)", top: 60, left: 8, width: 84, height: 9 },
  { id: 4, type: "nav",    label: "Top navigation", color: "#22c55e", bgColor: "rgba(34,197,94,0.08)",   top:  4, left: 0, width:100, height: 9 },
];

const INITIAL_ANNOTATION_DETAILS: AnnotationDetail[] = [
  {
    id: 1, type: "button", label: "Primary CTA — Log in", color: "#3b82f6",
    interaction: "onClick → validate form → POST /auth/login",
    validation: "Both email and password must be non-empty",
    errorState: "Show inline error: 'Invalid email or password'",
    successState: "Redirect to /dashboard, show toast 'Welcome back'",
    devNotes: "Use loading spinner during request. Disable button while loading. Handle rate limiting (429).",
    aiGenerated: true,
  },
  {
    id: 2, type: "input", label: "Email input field", color: "#a855f7",
    interaction: "onChange → validate email format in real-time",
    validation: "Must be valid email format (RFC 5322)",
    errorState: "Red border + 'Please enter a valid email address'",
    successState: "Green checkmark icon on valid format",
    devNotes: "Use type='email' with autocomplete='email'. Trim whitespace on blur.",
    aiGenerated: true,
  },
  {
    id: 3, type: "input", label: "Password input field", color: "#a855f7",
    interaction: "onChange → no real-time validation on login",
    validation: "Non-empty only (login, not signup)",
    errorState: "Red border on failed auth attempt",
    successState: "",
    devNotes: "Include show/hide toggle. autocomplete='current-password'.",
    aiGenerated: false,
  },
  {
    id: 4, type: "nav", label: "Status bar / nav area", color: "#22c55e",
    interaction: "Static — no interaction",
    validation: "N/A",
    errorState: "N/A",
    successState: "N/A",
    devNotes: "Respect safe-area-inset-top on iOS. Height: 44px + safe area.",
    aiGenerated: false,
  },
];

const SCREENS = [
  { id: "login",      name: "Login Screen",          status: "done"       as const },
  { id: "dashboard",  name: "Dashboard · Home",       status: "done"       as const },
  { id: "onboarding", name: "Onboarding · Welcome",   status: "processing" as const },
  { id: "settings",   name: "Settings",               status: "queued"     as const },
  { id: "profile",    name: "Profile",                status: "queued"     as const },
];

const STATUS_COLORS = { done: "#22c55e", processing: "#3b82f6", queued: "#d4d4d4" };

// ── Redline measurements (mocked spacing between annotation zones) ─────────────

const REDLINE_MEASUREMENTS = [
  { label: "Nav → Email",     value: "32px", top: "30%", left: "50%" },
  { label: "Email → Password",value: "8px",  top: "55%", left: "50%" },
  { label: "Password → CTA",  value: "12px", top: "66%", left: "50%" },
];

// ── Token references per annotation type ─────────────────────────────────────

const ANNOTATION_TOKENS: Record<AnnotationDetail["type"], string[]> = {
  button: ["color.primary", "color.bg.base", "spacing.4", "spacing.2", "radius.pill", "font.weight.semibold"],
  input:  ["color.border.subtle", "color.bg.elevated", "spacing.3", "radius.lg", "font.size.sm", "color.text.primary"],
  nav:    ["color.bg.surface", "spacing.4", "color.text.muted", "font.size.xs"],
  text:   ["color.text.primary", "font.size.base", "font.weight.regular", "font.tracking.normal"],
};

type ToolMode = "select" | "draw" | "zoom";
type RedlineMode = "none" | "spacing" | "all";

// ── Redline overlay ───────────────────────────────────────────────────────────

function RedlineOverlay({ mode }: { mode: RedlineMode }) {
  if (mode === "none") return null;
  return (
    <div className="absolute inset-0 z-20 pointer-events-none" aria-hidden="true">
      {/* Horizontal guides */}
      {mode === "all" && (
        <>
          {[14, 49, 60, 71].map((top) => (
            <div
              key={top}
              className="absolute"
              style={{
                top: `${top}%`,
                left: "5%",
                right: "5%",
                height: "1px",
                backgroundColor: "#f97316",
                opacity: 0.25,
              }}
            />
          ))}
        </>
      )}

      {/* Spacing labels */}
      {REDLINE_MEASUREMENTS.map((m, i) => (
        <div
          key={i}
          className="absolute flex items-center gap-1"
          style={{ top: m.top, left: m.left, transform: "translate(-50%, -50%)" }}
        >
          {/* Tick line */}
          <div
            className="shrink-0"
            style={{ width: "1px", height: "20px", backgroundColor: "#f97316", opacity: 0.8 }}
          />
          <span
            className="px-1.5 py-0.5 rounded bg-[#f97316] text-white"
            style={{ fontSize: "9px", fontWeight: 700, fontFamily: "monospace", lineHeight: 1, whiteSpace: "nowrap" }}
          >
            {m.value}
          </span>
          <div
            className="shrink-0"
            style={{ width: "1px", height: "20px", backgroundColor: "#f97316", opacity: 0.8 }}
          />
        </div>
      ))}
    </div>
  );
}

// ── New annotation dialog ─────────────────────────────────────────────────────

function DrawDialog({
  onAdd,
  onCancel,
}: {
  onAdd: (type: AnnotationDetail["type"], label: string) => void;
  onCancel: () => void;
}) {
  const [type, setType] = useState<AnnotationDetail["type"]>("button");
  const [label, setLabel] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  return (
    <div
      className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#1a1a1a] border border-[rgba(255,255,255,0.10)] rounded-[10px] shadow-lg p-4 flex flex-col gap-3 animate-scale-in"
      style={{ width: "260px" }}
      role="dialog"
      aria-label="New annotation"
    >
      <p style={{ fontSize: "13px", fontWeight: 540, letterSpacing: "-0.15px", color: "#ededed" }}>
        New annotation
      </p>

      {/* Type selector */}
      <div className="flex gap-1.5">
        {(["button", "input", "nav", "text"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setType(t)}
            className="flex-1 py-1.5 rounded-full capitalize transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299]"
            style={{
              fontSize: "11px",
              fontWeight: type === t ? 540 : 330,
              backgroundColor: type === t ? TYPE_COLORS[t].color : "rgba(255,255,255,0.08)",
              color: type === t ? "white" : "rgba(255,255,255,0.5)",
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Label input */}
      <input
        ref={inputRef}
        type="text"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && label.trim()) onAdd(type, label.trim());
          if (e.key === "Escape") onCancel();
        }}
        placeholder="Label (e.g. Submit button)"
        className="w-full border border-[rgba(255,255,255,0.10)] rounded-[6px] px-3 py-2 text-sm text-[#ededed] placeholder:text-[#555555] bg-[#111111] focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299] focus-visible:outline-offset-2"
        style={{ letterSpacing: "-0.1px" }}
      />

      <div className="flex gap-1.5">
        <Button variant="glass-dark" size="sm" onClick={onCancel} className="flex-1">
          Cancel
        </Button>
        <Button
          variant="black-pill"
          size="sm"
          onClick={() => label.trim() && onAdd(type, label.trim())}
          disabled={!label.trim()}
          className="flex-1 disabled:opacity-40"
        >
          Add
        </Button>
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function WorkspacePage() {
  const [canvasAnnotations, setCanvasAnnotations] = useState<CanvasAnnotation[]>(INITIAL_CANVAS_ANNOTATIONS);
  const [annotationDetails, setAnnotationDetails] = useState<AnnotationDetail[]>(INITIAL_ANNOTATION_DETAILS);
  const [selectedAnnotation, setSelectedAnnotation] = useState<number | null>(1);
  const [showAnnotations, setShowAnnotations] = useState(true);
  const [toolMode, setToolMode] = useState<ToolMode>("select");
  const [activeScreen, setActiveScreen] = useState("login");
  const [devNotes, setDevNotes] = useState(INITIAL_ANNOTATION_DETAILS[0].devNotes);
  const [exportOpen, setExportOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [regenerating, setRegenerating] = useState(false);
  const [showDrawDialog, setShowDrawDialog] = useState(false);
  const [redlineMode, setRedlineMode] = useState<RedlineMode>("none");
  const nextId = useRef(5);

  function cycleRedline() {
    setRedlineMode((v) => v === "none" ? "spacing" : v === "spacing" ? "all" : "none");
  }

  const selectedDetail = annotationDetails.find((a) => a.id === selectedAnnotation);

  // Sync devNotes with selected annotation
  useEffect(() => {
    if (selectedDetail) setDevNotes(selectedDetail.devNotes);
  }, [selectedDetail]);

  // Save devNotes back to state when it changes
  function saveDevNotes(notes: string) {
    setDevNotes(notes);
    setAnnotationDetails((prev) =>
      prev.map((a) => a.id === selectedAnnotation ? { ...a, devNotes: notes } : a)
    );
  }

  // Keyboard shortcuts
  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "a" || e.key === "A") setShowAnnotations((v) => !v);
      if (e.key === "v" || e.key === "V") { setToolMode("select"); setShowDrawDialog(false); }
      if (e.key === "d" || e.key === "D") setToolMode("draw");
      if (e.key === "z" || e.key === "Z") setToolMode("zoom");
      if (e.key === "Escape") { setShowDrawDialog(false); setToolMode("select"); }
      if (e.key === "+" || e.key === "=") setZoom((v) => Math.min(200, v + 25));
      if (e.key === "-") setZoom((v) => Math.max(25, v - 25));
      if (e.key === "ArrowRight") {
        const idx = SCREENS.findIndex((s) => s.id === activeScreen);
        if (idx < SCREENS.length - 1) setActiveScreen(SCREENS[idx + 1].id);
      }
      if (e.key === "ArrowLeft") {
        const idx = SCREENS.findIndex((s) => s.id === activeScreen);
        if (idx > 0) setActiveScreen(SCREENS[idx - 1].id);
      }
    },
    [activeScreen]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [handleKey]);

  function handleRegenerate() {
    if (!selectedAnnotation) return;
    setRegenerating(true);
    const REGEN_NOTES = [
      "Use loading spinner during request. Disable button while loading. Handle rate limiting (429).",
      "Debounce clicks by 300ms. Show a toast on success. Log analytics event 'cta_clicked'.",
      "ARIA label required. Support keyboard Enter key. Focus trap when modal opens.",
    ];
    setTimeout(() => {
      const next = REGEN_NOTES[Math.floor(Math.random() * REGEN_NOTES.length)];
      setAnnotationDetails((prev) =>
        prev.map((a) => a.id === selectedAnnotation ? { ...a, devNotes: next, aiGenerated: true } : a)
      );
      setDevNotes(next);
      setRegenerating(false);
    }, 1400);
  }

  function handleDeleteAnnotation() {
    if (!selectedAnnotation) return;
    setCanvasAnnotations((prev) => prev.filter((a) => a.id !== selectedAnnotation));
    setAnnotationDetails((prev) => prev.filter((a) => a.id !== selectedAnnotation));
    setSelectedAnnotation(null);
  }

  function handleDrawClick() {
    if (toolMode !== "draw") return;
    setShowDrawDialog(true);
  }

  function handleAddAnnotation(type: AnnotationDetail["type"], label: string) {
    const id = nextId.current++;
    const { color, bgColor } = TYPE_COLORS[type];
    const offsets = [0, 5, 10, 15, 20];
    const offset = offsets[(id % offsets.length)];

    const newCanvas: CanvasAnnotation = {
      id, type, label, color, bgColor,
      top: 20 + offset, left: 8, width: 84, height: 8,
    };
    const newDetail: AnnotationDetail = {
      id, type, label, color,
      interaction: "Define the trigger and action for this element",
      validation: "Specify validation rules",
      errorState: "Describe the error state",
      successState: "Describe the success state",
      devNotes: "Add implementation notes here",
      aiGenerated: false,
    };

    setCanvasAnnotations((prev) => [...prev, newCanvas]);
    setAnnotationDetails((prev) => [...prev, newDetail]);
    setSelectedAnnotation(id);
    setShowDrawDialog(false);
    setToolMode("select");
  }

  const currentScreenIdx = SCREENS.findIndex((s) => s.id === activeScreen);

  return (
    <div className="flex h-screen overflow-hidden bg-[#0d0d0d]">
      {/* ── Sidebar ── */}
      <Sidebar
        projectName="Mobile Banking App"
        screens={SCREENS.map((s) => ({ id: s.id, name: s.name, active: s.id === activeScreen }))}
        activeScreen={activeScreen}
        onScreenSelect={setActiveScreen}
      />

      {/* ── Main column ── */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* ── Toolbar ── */}
        <div className="flex items-center justify-between h-11 px-4 bg-[#141414] border-b border-[rgba(255,255,255,0.06)] shrink-0 gap-3">
          {/* Left: breadcrumb */}
          <div className="flex items-center gap-2 min-w-0">
            <Link
              href="/dashboard"
              className="flex items-center gap-1 text-[#888888] hover:text-[#ededed] transition-colors shrink-0 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299] rounded-sm"
              style={{ fontSize: "13px", fontWeight: 330, letterSpacing: "-0.1px" }}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path d="M10 6H2M2 6l3-3M2 6l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Dashboard
            </Link>
            <span className="text-[rgba(255,255,255,0.2)]" aria-hidden="true">/</span>
            <span className="text-[#ededed] truncate" style={{ fontSize: "13px", fontWeight: 450, letterSpacing: "-0.1px" }}>
              Mobile Banking App
            </span>
          </div>

          {/* Center: tool buttons */}
          <div className="flex items-center gap-1 bg-[rgba(255,255,255,0.06)] rounded-full p-1" role="toolbar" aria-label="Canvas tools">
            {(
              [
                { id: "select" as ToolMode, label: "Select (V)", icon: (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                    <path d="M2 2l8 4.5-4 1-2 4z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" fill={toolMode === "select" ? "white" : "none"} />
                  </svg>
                )},
                { id: "draw" as ToolMode, label: "Draw (D)", icon: (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                    <path d="M2 10l2-2 5-5-2-2-5 5-2 2 2 2z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                    <path d="M9 1l2 2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                  </svg>
                )},
                { id: "zoom" as ToolMode, label: "Zoom (Z)", icon: (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                    <circle cx="5" cy="5" r="3.5" stroke="currentColor" strokeWidth="1.2" />
                    <path d="M8 8l2.5 2.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                    <path d="M3.5 5h3M5 3.5v3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                  </svg>
                )},
              ] as const
            ).map(({ id, label, icon }) => (
              <button
                key={id}
                onClick={() => { setToolMode(id); if (id !== "draw") setShowDrawDialog(false); }}
                aria-pressed={toolMode === id}
                aria-label={label}
                className={`w-7 h-7 flex items-center justify-center rounded-full transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299] focus-visible:outline-offset-2 ${
                  toolMode === id ? "bg-[rgba(24,226,153,0.10)] text-[#18e299]" : "text-[#888888] hover:text-[#ededed] hover:bg-[rgba(255,255,255,0.06)]"
                }`}
              >
                {icon}
              </button>
            ))}

            <div className="w-px h-4 bg-[rgba(255,255,255,0.10)] mx-0.5" aria-hidden="true" />

            {/* Annotations toggle */}
            <button
              onClick={() => setShowAnnotations((v) => !v)}
              aria-pressed={showAnnotations}
              aria-label="Toggle annotations (A)"
              title="Toggle annotations (A)"
              className={`w-7 h-7 flex items-center justify-center rounded-full transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299] focus-visible:outline-offset-2 ${
                showAnnotations ? "bg-[rgba(24,226,153,0.10)] text-[#18e299]" : "text-[#888888] hover:text-[#ededed] hover:bg-[rgba(255,255,255,0.06)]"
              }`}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path d="M1 1h10a1 1 0 011 1v6a1 1 0 01-1 1H7.5L6 11l-1.5-2H1a1 1 0 01-1-1V2a1 1 0 011-1z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                <line x1="3" y1="5" x2="9" y2="5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
            </button>

            <div className="w-px h-4 bg-[rgba(255,255,255,0.10)] mx-0.5" aria-hidden="true" />

            {/* Redline toggle */}
            <button
              onClick={cycleRedline}
              aria-label={`Redline: ${redlineMode}. Click to cycle spacing → all → off.`}
              title={`Redline: ${redlineMode} (click to cycle)`}
              className={`w-7 h-7 flex items-center justify-center rounded-full transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299] focus-visible:outline-offset-2 ${
                redlineMode !== "none" ? "bg-[rgba(249,115,22,0.12)] text-[#f97316]" : "text-[#888888] hover:text-[#ededed] hover:bg-[rgba(255,255,255,0.06)]"
              }`}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path d="M1 11V1M11 11V1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                <path d="M3 6h6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                <path d="M3 3.5h6M3 8.5h6" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeOpacity="0.5" />
              </svg>
            </button>
          </div>

          {/* Right: nav + zoom + share + export */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Screen nav */}
            <button
              onClick={() => currentScreenIdx > 0 && setActiveScreen(SCREENS[currentScreenIdx - 1].id)}
              disabled={currentScreenIdx === 0}
              aria-label="Previous screen"
              className="w-6 h-6 flex items-center justify-center rounded-full text-[#888888] hover:text-[#ededed] hover:bg-[rgba(255,255,255,0.06)] disabled:opacity-30 transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299] focus-visible:outline-offset-2"
            >
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                <path d="M7 2L4 5l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <span
              className="text-[#888888]"
              style={{ fontSize: "11px", fontWeight: 400, letterSpacing: "0.3px", fontFamily: "var(--font-mono, monospace)", textTransform: "uppercase" }}
              aria-label={`Screen ${currentScreenIdx + 1} of ${SCREENS.length}`}
            >
              {currentScreenIdx + 1}/{SCREENS.length}
            </span>
            <button
              onClick={() => currentScreenIdx < SCREENS.length - 1 && setActiveScreen(SCREENS[currentScreenIdx + 1].id)}
              disabled={currentScreenIdx === SCREENS.length - 1}
              aria-label="Next screen"
              className="w-6 h-6 flex items-center justify-center rounded-full text-[#888888] hover:text-[#ededed] hover:bg-[rgba(255,255,255,0.06)] disabled:opacity-30 transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299] focus-visible:outline-offset-2"
            >
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                <path d="M3 2l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            <div className="w-px h-4 bg-[rgba(255,255,255,0.10)]" aria-hidden="true" />

            {/* Zoom */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => setZoom((v) => Math.max(25, v - 25))}
                aria-label="Zoom out (−)"
                title="Zoom out (−)"
                className="w-5 h-5 flex items-center justify-center rounded text-[#888888] hover:text-[#ededed] hover:bg-[rgba(255,255,255,0.06)] transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299]"
              >
                <svg width="8" height="8" viewBox="0 0 8 8" fill="none" aria-hidden="true">
                  <path d="M1 4h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
              <button
                onClick={() => setZoom(100)}
                className="text-[#888888] w-10 text-center rounded hover:bg-[rgba(255,255,255,0.06)] py-0.5 transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299]"
                style={{ fontSize: "11px", fontWeight: 400, letterSpacing: "0.3px", fontFamily: "var(--font-mono, monospace)" }}
                aria-label={`Zoom: ${zoom}%. Click to reset to 100%.`}
                title="Click to reset zoom"
              >
                {zoom}%
              </button>
              <button
                onClick={() => setZoom((v) => Math.min(200, v + 25))}
                aria-label="Zoom in (+)"
                title="Zoom in (+)"
                className="w-5 h-5 flex items-center justify-center rounded text-[#888888] hover:text-[#ededed] hover:bg-[rgba(255,255,255,0.06)] transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299]"
              >
                <svg width="8" height="8" viewBox="0 0 8 8" fill="none" aria-hidden="true">
                  <path d="M4 1v6M1 4h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <div className="w-px h-4 bg-[rgba(255,255,255,0.10)]" aria-hidden="true" />

            <Button variant="glass-dark" size="sm" onClick={() => setShareOpen(true)}>
              Share
            </Button>
            <Button variant="black-pill" size="sm" onClick={() => setExportOpen(true)}>
              Export
            </Button>
          </div>
        </div>

        {/* ── Canvas + Inspect row ── */}
        <div className="flex flex-1 overflow-hidden">
          {/* Canvas */}
          <main
            className="flex-1 overflow-hidden relative"
            style={{ cursor: toolMode === "draw" ? "crosshair" : toolMode === "zoom" ? "zoom-in" : "default" }}
            aria-label="Annotation canvas"
          >
            {showAnnotations ? (
              <AnnotationCanvas
                selectedAnnotation={selectedAnnotation}
                onAnnotationClick={(id) => { if (toolMode === "select") setSelectedAnnotation(id); }}
                annotations={canvasAnnotations}
                zoom={zoom}
              />
            ) : (
              <div
                className="w-full h-full flex items-center justify-center"
                style={{
                  backgroundColor: "#111111",
                  backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.08) 1px, transparent 1px)",
                  backgroundSize: "24px 24px",
                }}
              >
                <p className="text-[#888888]" style={{ fontSize: "13px", fontWeight: 330 }}>
                  Annotations hidden — press A to show
                </p>
              </div>
            )}

            {/* Redline overlay */}
            <RedlineOverlay mode={redlineMode} />

            {/* Draw overlay — captures clicks in draw mode */}
            {toolMode === "draw" && !showDrawDialog && (
              <div
                className="absolute inset-0 z-30"
                onClick={handleDrawClick}
                title="Click to add annotation"
              />
            )}

            {/* Draw dialog */}
            {showDrawDialog && (
              <DrawDialog
                onAdd={handleAddAnnotation}
                onCancel={() => { setShowDrawDialog(false); setToolMode("select"); }}
              />
            )}

            {/* Redline mode badge */}
            {redlineMode !== "none" && (
              <div
                className="absolute bottom-4 right-4 px-2.5 py-1 bg-[rgba(249,115,22,0.15)] text-[#f97316] border border-[rgba(249,115,22,0.25)] rounded-full pointer-events-none"
                style={{ fontSize: "10px", fontWeight: 540, letterSpacing: "0.3px", fontFamily: "var(--font-mono, monospace)", textTransform: "uppercase" }}
                aria-live="polite"
              >
                Redline · {redlineMode}
              </div>
            )}

            {/* Tool mode indicator */}
            {toolMode !== "select" && !showDrawDialog && (
              <div
                className="absolute bottom-4 left-1/2 -translate-x-1/2 px-3 py-1.5 bg-[#ededed] text-[#0d0d0d] rounded-full pointer-events-none"
                style={{ fontSize: "11px", fontWeight: 540, letterSpacing: "0.3px", fontFamily: "var(--font-mono, monospace)", textTransform: "uppercase" }}
                aria-live="polite"
              >
                {toolMode === "draw" ? "click canvas to add" : `${toolMode} mode`}
              </div>
            )}
          </main>

          {/* ── Inspect panel ── */}
          <aside
            className="w-72 shrink-0 border-l border-[rgba(255,255,255,0.06)] bg-[#141414] flex flex-col overflow-hidden"
            aria-label="Inspect panel"
          >
            {/* Panel header */}
            <div className="flex items-center justify-between px-4 h-11 border-b border-[rgba(255,255,255,0.06)]">
              <span
                className="text-[#888888] uppercase tracking-[0.54px]"
                style={{ fontSize: "10px", fontWeight: 400, fontFamily: "var(--font-mono, monospace)" }}
              >
                Inspect
              </span>
              {selectedAnnotation && (
                <div className="flex items-center gap-1.5">
                  {selectedDetail?.aiGenerated && (
                    <span
                      className="px-1.5 py-0.5 rounded-full bg-[#18e299] text-[#0d0d0d]"
                      style={{ fontSize: "9px", fontWeight: 540, letterSpacing: "0.3px", fontFamily: "var(--font-mono, monospace)", textTransform: "uppercase" }}
                    >
                      AI
                    </span>
                  )}
                  <span className="text-[#ededed]" style={{ fontSize: "12px", fontWeight: 450, letterSpacing: "-0.1px" }}>
                    #{selectedAnnotation}
                  </span>
                </div>
              )}
            </div>

            {selectedDetail ? (
              <div className="flex-1 overflow-y-auto">
                <div className="p-4 flex flex-col gap-4">
                  {/* Type + AI badge */}
                  <div className="flex items-center gap-2">
                    <span
                      className="px-2.5 py-1 rounded-full text-white"
                      style={{
                        backgroundColor: selectedDetail.color,
                        fontSize: "11px",
                        fontWeight: 540,
                        letterSpacing: "0.3px",
                        fontFamily: "var(--font-mono, monospace)",
                        textTransform: "uppercase",
                      }}
                    >
                      {selectedDetail.type}
                    </span>
                    {selectedDetail.aiGenerated && (
                      <span
                        className="px-2 py-1 rounded-full bg-[rgba(255,255,255,0.08)] text-[#888888]"
                        style={{ fontSize: "10px", fontWeight: 540, letterSpacing: "0.3px", fontFamily: "var(--font-mono, monospace)", textTransform: "uppercase" }}
                      >
                        AI generated
                      </span>
                    )}
                  </div>

                  <p className="text-[#ededed]" style={{ fontSize: "13px", fontWeight: 480, letterSpacing: "-0.15px" }}>
                    {selectedDetail.label}
                  </p>

                  {/* Fields */}
                  {[
                    { label: "Interaction",   value: selectedDetail.interaction  },
                    { label: "Validation",    value: selectedDetail.validation   },
                    { label: "Error state",   value: selectedDetail.errorState   },
                    { label: "Success state", value: selectedDetail.successState },
                  ].map(({ label, value }) => (
                    <div key={label} className="flex flex-col gap-1">
                      <span className="text-[#888888] uppercase tracking-[0.54px]" style={{ fontSize: "9px", fontWeight: 400, fontFamily: "var(--font-mono, monospace)" }}>
                        {label}
                      </span>
                      {value ? (
                        <p className="text-[#ededed]" style={{ fontSize: "12px", fontWeight: 330, letterSpacing: "-0.1px", lineHeight: 1.5 }}>
                          {value}
                        </p>
                      ) : (
                        <p className="text-[#555555] italic" style={{ fontSize: "12px", fontWeight: 320, letterSpacing: "-0.1px" }}>
                          Not specified
                        </p>
                      )}
                    </div>
                  ))}

                  {/* Token references */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[#888888] uppercase tracking-[0.54px]" style={{ fontSize: "9px", fontWeight: 400, fontFamily: "var(--font-mono, monospace)" }}>
                      Tokens
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {(ANNOTATION_TOKENS[selectedDetail.type] ?? []).map((token) => (
                        <span
                          key={token}
                          className="px-2 py-0.5 rounded-full bg-[rgba(24,226,153,0.08)] text-[#18e299] border border-[rgba(24,226,153,0.15)]"
                          style={{ fontSize: "10px", fontWeight: 450, fontFamily: "var(--font-mono, monospace)", letterSpacing: "0.2px" }}
                        >
                          {token}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Dev notes textarea */}
                  <div className="flex flex-col gap-1">
                    <span className="text-[#888888] uppercase tracking-[0.54px]" style={{ fontSize: "9px", fontWeight: 400, fontFamily: "var(--font-mono, monospace)" }}>
                      Dev notes
                    </span>
                    <textarea
                      value={devNotes}
                      onChange={(e) => saveDevNotes(e.target.value)}
                      rows={4}
                      className="w-full border border-[rgba(255,255,255,0.10)] rounded-[6px] px-3 py-2 text-[#ededed] bg-[#111111] resize-none hover:border-[rgba(255,255,255,0.18)] focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299] focus-visible:outline-offset-2"
                      style={{ fontSize: "12px", fontWeight: 330, letterSpacing: "-0.1px", lineHeight: 1.5 }}
                      aria-label="Developer notes"
                    />
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-2">
                    <button
                      onClick={handleRegenerate}
                      disabled={regenerating}
                      className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-[rgba(255,255,255,0.06)] hover:bg-[rgba(255,255,255,0.10)] text-[#ededed] rounded-full transition-colors disabled:opacity-60 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299] focus-visible:outline-offset-2"
                      style={{ fontSize: "12px", fontWeight: 450, letterSpacing: "-0.1px" }}
                      aria-label="Regenerate AI annotation"
                    >
                      {regenerating ? (
                        <>
                          <svg className="animate-spin w-3 h-3" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                            <circle cx="6" cy="6" r="4.5" stroke="rgba(255,255,255,0.15)" strokeWidth="1.5" />
                            <path d="M6 1.5a4.5 4.5 0 014.5 4.5" stroke="#ededed" strokeWidth="1.5" strokeLinecap="round" />
                          </svg>
                          Regenerating...
                        </>
                      ) : (
                        <>
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                            <path d="M10 6A4 4 0 112 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                            <path d="M10 3v3h-3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                          Regenerate AI
                        </>
                      )}
                    </button>

                    <button
                      className="w-full flex items-center justify-center gap-2 px-3 py-2 text-red-400 hover:bg-[rgba(239,68,68,0.08)] rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-red-400 focus-visible:outline-offset-2"
                      style={{ fontSize: "12px", fontWeight: 450, letterSpacing: "-0.1px" }}
                      onClick={handleDeleteAnnotation}
                      aria-label="Delete annotation"
                    >
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                        <path d="M2 3h8M4 3V2h4v1M5 5v4M7 5v4M3 3l.5 7h5l.5-7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      Delete annotation
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center px-4 text-center gap-3">
                <p className="text-[#888888]" style={{ fontSize: "13px", fontWeight: 320, letterSpacing: "-0.1px", lineHeight: 1.6 }}>
                  Click an annotation to inspect, or press D to draw a new one.
                </p>
                <button
                  onClick={() => setToolMode("draw")}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[rgba(255,255,255,0.06)] hover:bg-[rgba(255,255,255,0.10)] rounded-full text-[#ededed] transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299]"
                  style={{ fontSize: "12px", fontWeight: 450, letterSpacing: "-0.1px" }}
                >
                  <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                    <path d="M2 10l2-2 5-5-2-2-5 5-2 2 2 2z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                    <path d="M9 1l2 2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                  </svg>
                  Draw annotation
                </button>
              </div>
            )}

            {/* Panel footer: screen statuses */}
            <div className="border-t border-[rgba(255,255,255,0.06)] px-4 py-3">
              <p className="text-[#888888] uppercase tracking-[0.54px] mb-2" style={{ fontSize: "9px", fontWeight: 400, fontFamily: "var(--font-mono, monospace)" }}>
                Processing
              </p>
              <div className="flex flex-col gap-1.5">
                {SCREENS.slice(0, 3).map((s) => (
                  <div key={s.id} className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: STATUS_COLORS[s.status] }} aria-hidden="true" />
                    <span className="text-[#888888] truncate" style={{ fontSize: "11px", fontWeight: 330, letterSpacing: "-0.05px" }}>
                      {s.name}
                    </span>
                    <span
                      className="ml-auto shrink-0"
                      style={{ fontSize: "9px", fontWeight: 400, letterSpacing: "0.3px", fontFamily: "var(--font-mono, monospace)", textTransform: "uppercase", color: STATUS_COLORS[s.status] }}
                    >
                      {s.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Modals */}
      <ExportModal isOpen={exportOpen} onClose={() => setExportOpen(false)} />
      <ShareModal isOpen={shareOpen} onClose={() => setShareOpen(false)} />
    </div>
  );
}
