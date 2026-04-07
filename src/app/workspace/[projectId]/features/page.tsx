"use client";

import React, { useState } from "react";
import Link from "next/link";
import Sidebar from "@/components/layout/Sidebar";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";

// ── Types ─────────────────────────────────────────────────────────────────────

type Status = "In Progress" | "Done" | "Review";

interface EdgeCase {
  id: string;
  text: string;
}

interface OpenQuestion {
  id: string;
  text: string;
}

interface ChangelogEntry {
  id: string;
  date: string;
  author: string;
  message: string;
}

interface Feature {
  id: string;
  name: string;
  status: Status;
  screens: string[];
  summary: string;
}

// ── Mock data ─────────────────────────────────────────────────────────────────

const FEATURES: Feature[] = [
  { id: "auth", name: "Authentication", status: "Done", screens: ["Login Screen", "Signup", "Forgot Password"], summary: "Full auth flow including OAuth, email/password, and password recovery." },
  { id: "dashboard", name: "Dashboard", status: "In Progress", screens: ["Dashboard · Home", "Quick Actions"], summary: "The main home view showing project overview, recent activity, and quick actions." },
  { id: "canvas", name: "Canvas Workspace", status: "In Progress", screens: ["Canvas · Workspace", "Inspect Panel"], summary: "Core workspace for annotating design frames with AI-generated and manual annotations." },
  { id: "flows", name: "User Flow Editor", status: "Review", screens: ["Flow Editor", "Flow Settings"], summary: "Visual flow diagram builder connecting screens with directional edges." },
  { id: "export", name: "Export & Share", status: "Review", screens: ["Export Modal", "Share Modal"], summary: "Export annotated specs as PDF, Markdown, or JSON. Share via link with access controls." },
];

const INIT_EDGE_CASES: EdgeCase[] = [
  { id: "e1", text: "User enters incorrect password 5 times — show lockout notice" },
  { id: "e2", text: "Email address not found — show friendly 'check your email' message" },
  { id: "e3", text: "GitHub OAuth fails — fall back to email/password with error toast" },
  { id: "e4", text: "Session expires mid-session — redirect to login with 'session expired' message" },
];

const INIT_QUESTIONS: OpenQuestion[] = [
  { id: "q1", text: "Should we support magic link login in addition to password?" },
  { id: "q2", text: "What is the lockout policy — 5 attempts? 10?" },
];

const CHANGELOG: ChangelogEntry[] = [
  { id: "c1", date: "Apr 5", author: "Alex", message: "Added OAuth GitHub + Google buttons" },
  { id: "c2", date: "Apr 3", author: "AI", message: "Generated annotations for Login Screen" },
  { id: "c3", date: "Apr 1", author: "Alex", message: "Initial feature created from Figma import" },
];

const STATUS_COLORS: Record<Status, { bg: string; text: string }> = {
  "Done": { bg: "rgba(34,197,94,0.1)", text: "#16a34a" },
  "In Progress": { bg: "rgba(59,130,246,0.1)", text: "#2563eb" },
  "Review": { bg: "rgba(234,179,8,0.1)", text: "#a16207" },
};

// ── Collapsible section ───────────────────────────────────────────────────────

function Section({
  title,
  count,
  defaultOpen = true,
  children,
}: {
  title: string;
  count?: number;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border border-[rgba(255,255,255,0.06)] rounded-[8px] overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-5 py-3.5 bg-[rgba(255,255,255,0.03)] hover:bg-[rgba(255,255,255,0.05)] transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299] focus-visible:outline-offset-2"
        aria-expanded={open}
      >
        <div className="flex items-center gap-2">
          <span className="text-[#ededed]" style={{ fontSize: "13px", fontWeight: 540, letterSpacing: "-0.15px" }}>
            {title}
          </span>
          {count !== undefined && (
            <span
              className="px-1.5 py-0.5 rounded-full bg-[rgba(255,255,255,0.08)] text-[#888888]"
              style={{ fontSize: "10px", fontWeight: 540 }}
            >
              {count}
            </span>
          )}
        </div>
        <svg
          width="12" height="12" viewBox="0 0 12 12" fill="none"
          className={`transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        >
          <path d="M2 4l4 4 4-4" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && <div className="px-5 py-4">{children}</div>}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

const REGEN_SUMMARIES: Record<string, string[]> = {
  auth: [
    "Full auth flow including OAuth, email/password, and password recovery.",
    "Handles user identity across GitHub OAuth, Google OAuth, and email/password. Includes session management, token refresh, and secure password reset via email.",
    "Authentication module managing login, signup, and recovery flows. Integrates with Supabase Auth. Supports remember-me sessions and multi-factor auth (future).",
  ],
  dashboard: [
    "The main home view showing project overview, recent activity, and quick actions.",
    "Central hub displaying user projects in a filterable grid. Supports search, filter by category, and direct navigation to workspaces. Shows real-time activity feed.",
    "Primary landing page after login. Renders project cards with metadata, supports Figma import trigger, and shows notification count. Filter state persists across navigation.",
  ],
};

export default function FeaturesPage() {
  const [allFeatures, setAllFeatures] = useState<Feature[]>(FEATURES);
  const [activeFeatureId, setActiveFeatureId] = useState("auth");
  const [editingName, setEditingName] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [edgeCases, setEdgeCases] = useState<EdgeCase[]>(INIT_EDGE_CASES);
  const [questions, setQuestions] = useState<OpenQuestion[]>(INIT_QUESTIONS);
  const [newEdgeCase, setNewEdgeCase] = useState("");
  const [newQuestion, setNewQuestion] = useState("");
  const [addingFeature, setAddingFeature] = useState(false);
  const [newFeatureName, setNewFeatureName] = useState("");
  const [regenerating, setRegenerating] = useState(false);
  const [issueModalOpen, setIssueModalOpen] = useState(false);
  const [issueCopied, setIssueCopied] = useState(false);
  const regenIndexRef = React.useRef<Record<string, number>>({});

  const feature = allFeatures.find((f) => f.id === activeFeatureId)!;
  const [featureName, setFeatureName] = useState(feature.name);
  const [status, setStatus] = useState<Status>(feature.status);
  const [summary, setSummary] = useState(feature.summary);

  function switchFeature(id: string) {
    const f = allFeatures.find((f) => f.id === id)!;
    setActiveFeatureId(id);
    setFeatureName(f.name);
    setStatus(f.status);
    setSummary(f.summary);
    setEditingName(false);
    setStatusOpen(false);
  }

  function handleAddFeature() {
    if (!newFeatureName.trim()) return;
    const id = newFeatureName.trim().toLowerCase().replace(/\s+/g, "-");
    const newFeature: Feature = {
      id,
      name: newFeatureName.trim(),
      status: "In Progress",
      screens: [],
      summary: `AI summary for ${newFeatureName.trim()} will appear here after processing.`,
    };
    setAllFeatures((prev) => [...prev, newFeature]);
    setNewFeatureName("");
    setAddingFeature(false);
    switchFeature(id);
  }

  function handleRegenerate() {
    setRegenerating(true);
    const summaries = REGEN_SUMMARIES[activeFeatureId] ?? [
      "This feature handles the core workflow for users interacting with this part of the product.",
      "AI-generated documentation covers primary user interactions, edge cases, and implementation notes.",
    ];
    const idx = ((regenIndexRef.current[activeFeatureId] ?? 0) + 1) % summaries.length;
    regenIndexRef.current[activeFeatureId] = idx;
    setTimeout(() => {
      setSummary(summaries[idx]);
      setRegenerating(false);
    }, 900);
  }

  function handleExportDocs() {
    const lines = [
      `# ${featureName}`,
      `> Status: ${status} | Project: Mobile Banking App`,
      "",
      "## Summary",
      summary,
      "",
      "## Screens",
      ...feature.screens.map((s) => `- ${s}`),
      "",
      "## Edge Cases",
      ...edgeCases.map((e) => `- ${e.text}`),
      "",
      "## Open Questions",
      ...questions.map((q) => `? ${q.text}`),
      "",
      "## Changelog",
      ...CHANGELOG.map((c) => `- [${c.date}] ${c.author}: ${c.message}`),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${featureName.replace(/\s+/g, "-").toLowerCase()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function generateIssueMarkdown() {
    return [
      `## Feature: ${featureName}`,
      ``,
      `**Status:** ${status}  `,
      `**Project:** Mobile Banking App  `,
      `**Screens:** ${feature.screens.join(", ")}`,
      ``,
      `### Summary`,
      summary,
      ``,
      `### Edge Cases`,
      ...edgeCases.map((e) => `- [ ] ${e.text}`),
      ``,
      `### Open Questions`,
      ...questions.map((q) => `- [ ] ${q.text}`),
      ``,
      `### Acceptance Criteria`,
      `- [ ] All screens match the approved Figma frames`,
      `- [ ] Edge cases handled with appropriate user feedback`,
      `- [ ] No open questions blocking implementation`,
      ``,
      `---`,
      `*Generated by FlowForge · ${new Date().toLocaleDateString()}*`,
    ].join("\n");
  }

  function addEdgeCase() {
    if (!newEdgeCase.trim()) return;
    setEdgeCases((prev) => [...prev, { id: `e${Date.now()}`, text: newEdgeCase.trim() }]);
    setNewEdgeCase("");
  }

  function removeEdgeCase(id: string) {
    setEdgeCases((prev) => prev.filter((e) => e.id !== id));
  }

  function addQuestion() {
    if (!newQuestion.trim()) return;
    setQuestions((prev) => [...prev, { id: `q${Date.now()}`, text: newQuestion.trim() }]);
    setNewQuestion("");
  }

  const statusColor = STATUS_COLORS[status];

  return (
    <div className="flex h-screen overflow-hidden bg-[#0d0d0d]">
      {/* Sidebar */}
      <Sidebar projectName="Mobile Banking App" />

      {/* Main */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Toolbar */}
        <div className="flex items-center justify-between h-11 px-4 bg-[#141414] border-b border-[rgba(255,255,255,0.06)] shrink-0">
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="flex items-center gap-1 text-[#888888] hover:text-[#ededed] transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299] rounded-sm"
              style={{ fontSize: "13px", fontWeight: 330, letterSpacing: "-0.1px" }}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path d="M10 6H2M2 6l3-3M2 6l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Dashboard
            </Link>
            <span className="text-[#555555]">/</span>
            <span className="text-[#ededed]" style={{ fontSize: "13px", fontWeight: 450, letterSpacing: "-0.1px" }}>Features</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="glass-dark" size="sm" onClick={() => setIssueModalOpen(true)}>
              <svg width="11" height="11" viewBox="0 0 12 12" fill="none" className="mr-1" aria-hidden="true">
                <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.2" />
                <path d="M6 4v2.5M6 8h.01" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
              Create Issue
            </Button>
            <Button variant="black-pill" size="sm" onClick={handleExportDocs}>Export docs</Button>
          </div>
        </div>

        {/* Content */}
        <div className="flex flex-1 overflow-hidden">
          {/* Feature list sidebar */}
          <nav
            className="w-52 shrink-0 border-r border-[rgba(255,255,255,0.06)] flex flex-col overflow-hidden"
            aria-label="Features list"
          >
            <div className="px-4 py-3 border-b border-[rgba(255,255,255,0.06)]">
              <span
                className="text-[#888888] uppercase tracking-[0.54px]"
                style={{ fontSize: "9px", fontWeight: 400, fontFamily: "var(--font-mono, monospace)" }}
              >
                Features
              </span>
            </div>
            <ul role="list" className="flex-1 overflow-y-auto p-2 flex flex-col gap-0.5">
              {allFeatures.map((f) => (
                <li key={f.id}>
                  <button
                    onClick={() => switchFeature(f.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-[6px] text-left transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299] focus-visible:outline-offset-2 ${
                      f.id === activeFeatureId ? "bg-[rgba(24,226,153,0.10)] text-[#18e299]" : "text-[#888888] hover:bg-[rgba(255,255,255,0.05)] hover:text-[#ededed]"
                    }`}
                    aria-current={f.id === activeFeatureId ? "page" : undefined}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: f.id === activeFeatureId ? "#18e299" : STATUS_COLORS[f.status].text }}
                      aria-hidden="true"
                    />
                    <span
                      className="truncate"
                      style={{ fontSize: "12px", fontWeight: f.id === activeFeatureId ? 480 : 330, letterSpacing: "-0.1px" }}
                    >
                      {f.name}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="border-t border-[rgba(255,255,255,0.06)] p-2">
              {addingFeature ? (
                <div className="flex flex-col gap-1.5 p-1">
                  <input
                    type="text"
                    autoFocus
                    value={newFeatureName}
                    onChange={(e) => setNewFeatureName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleAddFeature();
                      if (e.key === "Escape") { setAddingFeature(false); setNewFeatureName(""); }
                    }}
                    placeholder="Feature name..."
                    className="w-full border border-[rgba(255,255,255,0.10)] rounded-[6px] px-2.5 py-1.5 text-sm text-[#ededed] placeholder:text-[#555555] bg-[#111111] focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299] focus-visible:outline-offset-2"
                    style={{ fontSize: "12px", letterSpacing: "-0.1px" }}
                  />
                  <div className="flex gap-1">
                    <button
                      onClick={handleAddFeature}
                      disabled={!newFeatureName.trim()}
                      className="flex-1 py-1 bg-[#ededed] text-[#0d0d0d] rounded-full text-center transition-colors disabled:opacity-40 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299]"
                      style={{ fontSize: "11px", fontWeight: 450 }}
                    >
                      Add
                    </button>
                    <button
                      onClick={() => { setAddingFeature(false); setNewFeatureName(""); }}
                      className="flex-1 py-1 bg-[rgba(255,255,255,0.08)] text-[#ededed] rounded-full text-center hover:bg-[rgba(255,255,255,0.12)] transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299]"
                      style={{ fontSize: "11px", fontWeight: 450 }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setAddingFeature(true)}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-[6px] text-[#888888] hover:text-[#ededed] hover:bg-[rgba(255,255,255,0.05)] transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299] focus-visible:outline-offset-2"
                  style={{ fontSize: "12px", fontWeight: 330, letterSpacing: "-0.1px" }}
                  aria-label="Add new feature"
                >
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                    <path d="M5 1v8M1 5h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                  Add feature
                </button>
              )}
            </div>
          </nav>

          {/* Feature detail */}
          <main className="flex-1 overflow-y-auto px-8 py-7 flex flex-col gap-6 max-w-3xl">
            {/* Name + status */}
            <div className="flex items-start justify-between gap-4">
              {editingName ? (
                <input
                  type="text"
                  value={featureName}
                  onChange={(e) => setFeatureName(e.target.value)}
                  onBlur={() => setEditingName(false)}
                  onKeyDown={(e) => e.key === "Enter" && setEditingName(false)}
                  autoFocus
                  className="text-[#ededed] bg-transparent border-b-2 border-[#ededed] outline-none flex-1"
                  style={{ fontSize: "28px", fontWeight: 400, letterSpacing: "-0.56px", lineHeight: 1.2 }}
                  aria-label="Feature name"
                />
              ) : (
                <h1
                  className="text-[#ededed] cursor-text hover:opacity-70 transition-opacity flex-1"
                  style={{ fontSize: "28px", fontWeight: 400, letterSpacing: "-0.56px", lineHeight: 1.2 }}
                  onClick={() => setEditingName(true)}
                  title="Click to edit"
                >
                  {featureName}
                </h1>
              )}

              {/* Status badge dropdown */}
              <div className="relative shrink-0 mt-1.5">
                <button
                  onClick={() => setStatusOpen((v) => !v)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299] focus-visible:outline-offset-2"
                  style={{
                    fontSize: "12px",
                    fontWeight: 540,
                    letterSpacing: "-0.1px",
                    backgroundColor: statusColor.bg,
                    color: statusColor.text,
                  }}
                  aria-label={`Status: ${status}. Click to change.`}
                  aria-expanded={statusOpen}
                >
                  {status}
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                    <path d="M2 3.5l3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                {statusOpen && (
                  <div className="absolute top-full right-0 mt-1 bg-[#1a1a1a] border border-[rgba(255,255,255,0.08)] rounded-[8px] shadow-[rgba(0,0,0,0.5)_0px_4px_16px] overflow-hidden z-10 animate-scale-in">
                    {(["In Progress", "Review", "Done"] as Status[]).map((s) => (
                      <button
                        key={s}
                        onClick={() => { setStatus(s); setStatusOpen(false); }}
                        className="w-full flex items-center gap-2 px-3 py-2 hover:bg-[rgba(255,255,255,0.06)] text-left transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299]"
                        style={{
                          fontSize: "12px",
                          fontWeight: s === status ? 540 : 330,
                          color: STATUS_COLORS[s].text,
                          backgroundColor: s === status ? STATUS_COLORS[s].bg : "transparent",
                        }}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* AI Summary */}
            <Section title="AI Summary" defaultOpen>
              <textarea
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                rows={3}
                className="w-full bg-transparent text-[#888888] resize-none outline-none border-none p-0"
                style={{ fontSize: "14px", fontWeight: 330, letterSpacing: "-0.1px", lineHeight: 1.6 }}
                aria-label="Feature summary"
              />
              <button
                onClick={handleRegenerate}
                disabled={regenerating}
                className="mt-2 flex items-center gap-1.5 text-[#888888] hover:text-[#ededed] transition-colors disabled:opacity-50 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299] rounded-sm"
                style={{ fontSize: "11px", fontWeight: 450, letterSpacing: "-0.05px" }}
                aria-label="Regenerate AI summary"
              >
                {regenerating ? (
                  <>
                    <svg className="animate-spin w-2.5 h-2.5" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                      <circle cx="6" cy="6" r="4.5" stroke="rgba(0,0,0,0.15)" strokeWidth="1.5" />
                      <path d="M6 1.5a4.5 4.5 0 014.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                    Regenerating...
                  </>
                ) : (
                  <>
                    <svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                      <path d="M10 6A4 4 0 112 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      <path d="M10 3v3h-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Regenerate
                  </>
                )}
              </button>
            </Section>

            {/* Screens */}
            <Section title="Screens" count={feature.screens.length}>
              <div className="grid grid-cols-3 gap-3">
                {feature.screens.map((screen) => (
                  <div key={screen} className="flex flex-col gap-1.5">
                    <div className="aspect-[9/16] bg-[#1a1a1a] rounded-[6px] border border-[rgba(255,255,255,0.06)] flex flex-col overflow-hidden relative">
                      <div className="h-4 bg-[rgba(255,255,255,0.12)]" />
                      <div className="flex-1 p-1.5 flex flex-col gap-1">
                        <div className="w-10 h-1 rounded bg-[rgba(255,255,255,0.10)]" />
                        <div className="w-14 h-0.5 rounded bg-[rgba(255,255,255,0.06)]" />
                        <div className="mt-auto w-full h-3 rounded-sm bg-[rgba(255,255,255,0.15)]" />
                      </div>
                    </div>
                    <p
                      className="text-[#888888] text-center"
                      style={{ fontSize: "10px", fontWeight: 330, letterSpacing: "-0.05px" }}
                    >
                      {screen}
                    </p>
                  </div>
                ))}
              </div>
            </Section>

            {/* User flow */}
            <Section title="User Flow" defaultOpen={false}>
              <div className="flex items-center gap-3 overflow-x-auto pb-2">
                {feature.screens.map((screen, i) => (
                  <React.Fragment key={screen}>
                    <div
                      className="shrink-0 px-3 py-2 bg-[rgba(255,255,255,0.06)] rounded-[6px] border border-[rgba(255,255,255,0.08)] text-[#ededed]"
                      style={{ fontSize: "11px", fontWeight: 450, letterSpacing: "-0.05px", whiteSpace: "nowrap" }}
                    >
                      {screen}
                    </div>
                    {i < feature.screens.length - 1 && (
                      <svg width="20" height="8" viewBox="0 0 20 8" fill="none" aria-hidden="true" className="shrink-0">
                        <path d="M0 4h17M14 1l3 3-3 3" stroke="rgba(255,255,255,0.3)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </Section>

            {/* Edge cases */}
            <Section title="Edge Cases" count={edgeCases.length}>
              <ul className="flex flex-col gap-1.5 mb-3" role="list">
                {edgeCases.map((ec) => (
                  <li key={ec.id} className="flex items-start gap-2.5 group">
                    <span className="w-1 h-1 rounded-full bg-[rgba(255,255,255,0.3)] shrink-0 mt-2" aria-hidden="true" />
                    <span
                      className="flex-1 text-[#888888]"
                      style={{ fontSize: "13px", fontWeight: 330, letterSpacing: "-0.1px", lineHeight: 1.5 }}
                    >
                      {ec.text}
                    </span>
                    <button
                      onClick={() => removeEdgeCase(ec.id)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity w-5 h-5 flex items-center justify-center rounded-full hover:bg-[rgba(255,255,255,0.08)] text-[#555555] hover:text-[#ededed] focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299] shrink-0"
                      aria-label={`Remove edge case: ${ec.text}`}
                    >
                      <svg width="8" height="8" viewBox="0 0 8 8" fill="none" aria-hidden="true">
                        <path d="M1 1l6 6M7 1L1 7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newEdgeCase}
                  onChange={(e) => setNewEdgeCase(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addEdgeCase()}
                  placeholder="Add edge case..."
                  className="flex-1 border border-[rgba(255,255,255,0.10)] rounded-[6px] px-3 py-1.5 text-sm text-[#ededed] placeholder:text-[#555555] bg-[#111111] hover:border-[rgba(255,255,255,0.18)] focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299] focus-visible:outline-offset-2"
                  style={{ letterSpacing: "-0.1px" }}
                  aria-label="New edge case"
                />
                <Button variant="black-pill" size="sm" onClick={addEdgeCase}>Add</Button>
              </div>
            </Section>

            {/* Open questions */}
            <Section title="Open Questions" count={questions.length} defaultOpen={false}>
              <ul className="flex flex-col gap-1.5 mb-3" role="list">
                {questions.map((q) => (
                  <li key={q.id} className="flex items-start gap-2.5">
                    <span className="text-[#555555] shrink-0 mt-0.5" style={{ fontSize: "12px" }} aria-hidden="true">?</span>
                    <span
                      className="flex-1 text-[#888888]"
                      style={{ fontSize: "13px", fontWeight: 330, letterSpacing: "-0.1px", lineHeight: 1.5 }}
                    >
                      {q.text}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newQuestion}
                  onChange={(e) => setNewQuestion(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addQuestion()}
                  placeholder="Add open question..."
                  className="flex-1 border border-[rgba(255,255,255,0.10)] rounded-[6px] px-3 py-1.5 text-sm text-[#ededed] placeholder:text-[#555555] bg-[#111111] hover:border-[rgba(255,255,255,0.18)] focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299] focus-visible:outline-offset-2"
                  style={{ letterSpacing: "-0.1px" }}
                  aria-label="New open question"
                />
                <Button variant="black-pill" size="sm" onClick={addQuestion}>Add</Button>
              </div>
            </Section>

            {/* Changelog */}
            <Section title="Changelog" count={CHANGELOG.length} defaultOpen={false}>
              <ol className="flex flex-col" aria-label="Feature changelog">
                {CHANGELOG.map((entry, i) => (
                  <li key={entry.id} className="flex gap-3">
                    {/* Timeline line */}
                    <div className="flex flex-col items-center">
                      <div className="w-2 h-2 rounded-full bg-[rgba(255,255,255,0.20)] shrink-0 mt-0.5" aria-hidden="true" />
                      {i < CHANGELOG.length - 1 && (
                        <div className="w-px flex-1 bg-[rgba(255,255,255,0.06)] my-1" aria-hidden="true" />
                      )}
                    </div>
                    <div className="pb-4 flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span
                          className="text-[#ededed]"
                          style={{ fontSize: "12px", fontWeight: 480, letterSpacing: "-0.1px" }}
                        >
                          {entry.author}
                        </span>
                        <span
                          className="text-[#555555]"
                          style={{ fontSize: "11px", fontWeight: 400, letterSpacing: "0.3px", fontFamily: "var(--font-mono, monospace)", textTransform: "uppercase" }}
                        >
                          {entry.date}
                        </span>
                      </div>
                      <p
                        className="text-[#888888]"
                        style={{ fontSize: "12px", fontWeight: 320, letterSpacing: "-0.05px", lineHeight: 1.5 }}
                      >
                        {entry.message}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </Section>
          </main>
        </div>
      </div>

      {/* Issue modal */}
      <Modal isOpen={issueModalOpen} onClose={() => { setIssueModalOpen(false); setIssueCopied(false); }} title="Create GitHub Issue" maxWidth="max-w-lg">
        <div className="flex flex-col gap-4">
          <p className="text-[#888888]" style={{ fontSize: "13px", fontWeight: 330, letterSpacing: "-0.1px", lineHeight: 1.6 }}>
            Copy this markdown to create a GitHub issue for <span className="text-[#ededed] font-medium">{featureName}</span>.
          </p>
          <pre
            className="w-full rounded-[8px] border border-[rgba(255,255,255,0.08)] bg-[#111111] p-4 overflow-auto text-[#888888]"
            style={{ fontSize: "11px", fontFamily: "var(--font-mono, monospace)", lineHeight: 1.7, maxHeight: "320px" }}
          >
            {generateIssueMarkdown()}
          </pre>
          <div className="flex justify-end gap-2.5">
            <Button variant="glass-dark" size="sm" onClick={() => { setIssueModalOpen(false); setIssueCopied(false); }}>
              Close
            </Button>
            <Button
              variant="black-pill"
              size="sm"
              onClick={() => {
                navigator.clipboard.writeText(generateIssueMarkdown());
                setIssueCopied(true);
                setTimeout(() => setIssueCopied(false), 2000);
              }}
            >
              {issueCopied ? (
                <>
                  <svg width="11" height="11" viewBox="0 0 12 12" fill="none" className="mr-1" aria-hidden="true">
                    <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Copied!
                </>
              ) : "Copy markdown"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
