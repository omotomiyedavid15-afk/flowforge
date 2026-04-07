"use client";

import React, { useState, useCallback, useRef } from "react";
import Link from "next/link";
import Sidebar from "@/components/layout/Sidebar";
import Button from "@/components/ui/Button";
import {
  ReactFlow,
  Node,
  Edge,
  Controls,
  MiniMap,
  Background,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  MarkerType,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

// ── Custom Node ───────────────────────────────────────────────────────────────

function ScreenNode({ data }: { data: { name: string; number: number; status: string } }) {
  return (
    <div
      className="bg-[#1a1a1a] border-2 border-[rgba(255,255,255,0.10)] rounded-[10px] shadow-sm hover:border-[rgba(255,255,255,0.20)] transition-colors overflow-hidden"
      style={{ width: "140px" }}
    >
      <div className="h-[90px] bg-[#222222] relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-50"
          style={{
            backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.08) 1px, transparent 1px)",
            backgroundSize: "10px 10px",
          }}
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-16 h-24 bg-[#1a1a1a] rounded-[4px] border border-[rgba(255,255,255,0.10)] shadow-sm flex flex-col overflow-hidden">
            <div className="h-3 bg-[rgba(255,255,255,0.15)]" />
            <div className="flex-1 p-1 flex flex-col gap-0.5">
              <div className="w-8 h-0.5 rounded bg-[rgba(255,255,255,0.15)]" />
              <div className="w-12 h-0.5 rounded bg-[rgba(255,255,255,0.08)]" />
              <div className="mt-auto w-full h-2 rounded-sm bg-[rgba(255,255,255,0.20)]" />
            </div>
          </div>
        </div>
      </div>
      <div className="px-3 py-2.5 border-t border-[rgba(255,255,255,0.06)]">
        <p className="text-[#ededed] truncate" style={{ fontSize: "11px", fontWeight: 540, letterSpacing: "-0.1px" }}>
          {data.name}
        </p>
        <div className="flex items-center gap-1.5 mt-0.5">
          <span
            className="text-[#555555]"
            style={{ fontSize: "9px", fontWeight: 400, letterSpacing: "0.3px", fontFamily: "var(--font-mono, monospace)", textTransform: "uppercase" }}
          >
            Screen {data.number}
          </span>
          <span
            className="px-1.5 py-px rounded-full"
            style={{
              fontSize: "8px",
              fontWeight: 540,
              letterSpacing: "0.2px",
              fontFamily: "var(--font-mono, monospace)",
              textTransform: "uppercase",
              backgroundColor: data.status === "done" ? "rgba(34,197,94,0.12)" : data.status === "processing" ? "rgba(59,130,246,0.12)" : "rgba(0,0,0,0.06)",
              color: data.status === "done" ? "#16a34a" : data.status === "processing" ? "#2563eb" : "#737373",
            }}
          >
            {data.status}
          </span>
        </div>
      </div>
    </div>
  );
}

const nodeTypes = { screen: ScreenNode };

// ── Initial graph ─────────────────────────────────────────────────────────────

const INIT_NODES: Node[] = [
  { id: "welcome",    type: "screen", position: { x:  80, y: 200 }, data: { name: "Welcome",    number: 1, status: "done"       } },
  { id: "onboarding", type: "screen", position: { x: 320, y: 100 }, data: { name: "Onboarding", number: 2, status: "done"       } },
  { id: "dashboard",  type: "screen", position: { x: 560, y: 200 }, data: { name: "Dashboard",  number: 3, status: "done"       } },
  { id: "settings",   type: "screen", position: { x: 800, y: 100 }, data: { name: "Settings",   number: 4, status: "processing" } },
  { id: "canvas",     type: "screen", position: { x: 800, y: 340 }, data: { name: "Canvas",     number: 5, status: "queued"     } },
];

const edgeStyle = { stroke: "#888888", strokeWidth: 1.5 };

const INIT_EDGES: Edge[] = [
  { id: "e1", source: "welcome",   target: "onboarding", label: "click next", markerEnd: { type: MarkerType.ArrowClosed, width: 12, height: 12 }, style: edgeStyle, labelStyle: { fontSize: 10, fontWeight: 450, fill: "#ededed", fontFamily: "var(--font-mono, monospace)", textTransform: "uppercase" as const, letterSpacing: "0.3px" }, labelBgStyle: { fill: "#1a1a1a", fillOpacity: 0.9 }, labelBgPadding: [4, 6] as [number, number], labelBgBorderRadius: 4 },
  { id: "e2", source: "onboarding", target: "dashboard",  label: "submit",     markerEnd: { type: MarkerType.ArrowClosed, width: 12, height: 12 }, style: edgeStyle, labelStyle: { fontSize: 10, fontWeight: 450, fill: "#ededed", fontFamily: "var(--font-mono, monospace)", textTransform: "uppercase" as const, letterSpacing: "0.3px" }, labelBgStyle: { fill: "#1a1a1a", fillOpacity: 0.9 }, labelBgPadding: [4, 6] as [number, number], labelBgBorderRadius: 4 },
  { id: "e3", source: "dashboard",  target: "settings",   label: "navigate",   markerEnd: { type: MarkerType.ArrowClosed, width: 12, height: 12 }, style: edgeStyle, labelStyle: { fontSize: 10, fontWeight: 450, fill: "#ededed", fontFamily: "var(--font-mono, monospace)", textTransform: "uppercase" as const, letterSpacing: "0.3px" }, labelBgStyle: { fill: "#1a1a1a", fillOpacity: 0.9 }, labelBgPadding: [4, 6] as [number, number], labelBgBorderRadius: 4 },
  { id: "e4", source: "dashboard",  target: "canvas",     label: "open",       markerEnd: { type: MarkerType.ArrowClosed, width: 12, height: 12 }, style: edgeStyle, labelStyle: { fontSize: 10, fontWeight: 450, fill: "#ededed", fontFamily: "var(--font-mono, monospace)", textTransform: "uppercase" as const, letterSpacing: "0.3px" }, labelBgStyle: { fill: "#1a1a1a", fillOpacity: 0.9 }, labelBgPadding: [4, 6] as [number, number], labelBgBorderRadius: 4 },
];

// ── AI Suggestions ────────────────────────────────────────────────────────────

interface AISuggestion {
  id: string;
  from: string;
  to: string;
  label: string;
  reason: string;
  accepted: boolean | null;
}

const INIT_SUGGESTIONS: AISuggestion[] = [
  { id: "s1", from: "Settings", to: "Dashboard", label: "back",  reason: "Users typically return to Dashboard from Settings via a back action", accepted: null },
  { id: "s2", from: "Canvas",   to: "Dashboard", label: "close", reason: "Canvas workspace likely has a close/back action leading to Dashboard",  accepted: null },
  { id: "s3", from: "Welcome",  to: "Dashboard", label: "skip",  reason: "Returning users may skip onboarding entirely",                           accepted: null },
];

const MORE_SUGGESTIONS: AISuggestion[] = [
  { id: "s4", from: "Settings",   to: "Canvas",    label: "open editor", reason: "Settings may include a shortcut to open the editor directly",         accepted: null },
  { id: "s5", from: "Dashboard",  to: "Onboarding",label: "help",        reason: "A help/re-onboarding flow from Dashboard is common in SaaS apps",    accepted: null },
  { id: "s6", from: "Canvas",     to: "Settings",  label: "preferences", reason: "Canvas editor typically links to preference settings for the project", accepted: null },
];

// ── Page ──────────────────────────────────────────────────────────────────────

export default function FlowsPage() {
  const [nodes, setNodes, onNodesChange] = useNodesState(INIT_NODES);
  const [edges, setEdges, onEdgesChange] = useEdgesState(INIT_EDGES);
  const [suggestions, setSuggestions] = useState<AISuggestion[]>(INIT_SUGGESTIONS);
  const [addingScreen, setAddingScreen] = useState(false);
  const [newScreenName, setNewScreenName] = useState("");
  const [generating, setGenerating] = useState(false);
  const [moreLoaded, setMoreLoaded] = useState(false);
  const [exported, setExported] = useState(false);
  const nodeCount = useRef(nodes.length + 1);

  const onConnect = useCallback(
    (params: Connection) => {
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            markerEnd: { type: MarkerType.ArrowClosed, width: 12, height: 12 },
            style: edgeStyle,
          },
          eds
        )
      );
    },
    [setEdges]
  );

  function handleSuggestion(id: string, accepted: boolean) {
    setSuggestions((prev) => prev.map((s) => (s.id === id ? { ...s, accepted } : s)));
    if (accepted) {
      const s = suggestions.find((s) => s.id === id);
      if (s) {
        const newId = `e-${id}`;
        const sourceId = s.from.toLowerCase();
        const targetId = s.to.toLowerCase().replace(/ /g, "-");
        const sourceNode = nodes.find((n) => n.data.name === s.from);
        const targetNode = nodes.find((n) => n.data.name === s.to);
        if (sourceNode && targetNode) {
          setEdges((eds) =>
            addEdge(
              {
                id: newId,
                source: sourceNode.id,
                target: targetNode.id,
                label: s.label,
                markerEnd: { type: MarkerType.ArrowClosed, width: 12, height: 12 },
                style: { ...edgeStyle, strokeDasharray: "4 2" },
                labelStyle: { fontSize: 10, fontWeight: 450, fill: "#16a34a" },
                labelBgStyle: { fill: "#f0fdf4", fillOpacity: 0.95 },
                labelBgPadding: [4, 6] as [number, number],
                labelBgBorderRadius: 4,
              },
              eds
            )
          );
        }
        void sourceId; void targetId;
      }
    }
  }

  function handleAddScreen() {
    if (!newScreenName.trim()) return;
    const id = newScreenName.toLowerCase().replace(/\s+/g, "-");
    const num = nodeCount.current++;
    const newNode: Node = {
      id,
      type: "screen",
      position: { x: 200 + (num % 4) * 200, y: 480 },
      data: { name: newScreenName.trim(), number: num, status: "queued" },
    };
    setNodes((nds) => [...nds, newNode]);
    setNewScreenName("");
    setAddingScreen(false);
  }

  function handleGenerateMore() {
    if (moreLoaded) return;
    setGenerating(true);
    setTimeout(() => {
      setSuggestions((prev) => [...prev, ...MORE_SUGGESTIONS]);
      setGenerating(false);
      setMoreLoaded(true);
    }, 1200);
  }

  function handleExportFlow() {
    const lines = ["# User Flow Export", "", "## Screens", ...nodes.map((n) => `- ${n.data.name as string} (Screen ${n.data.number as number})`), "", "## Connections", ...edges.map((e) => `- ${e.source} → ${e.target}${e.label ? ` [${e.label}]` : ""}`)];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "user-flow.md";
    a.click();
    URL.revokeObjectURL(url);
    setExported(true);
    setTimeout(() => setExported(false), 2000);
  }

  const pendingSuggestions = suggestions.filter((s) => s.accepted === null);
  const resolvedCount = suggestions.filter((s) => s.accepted !== null).length;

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
            <span className="text-[#ededed]" style={{ fontSize: "13px", fontWeight: 450, letterSpacing: "-0.1px" }}>User Flows</span>
          </div>

          <div className="flex items-center gap-2">
            {/* Add screen — inline input or button */}
            {addingScreen ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  autoFocus
                  value={newScreenName}
                  onChange={(e) => setNewScreenName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleAddScreen();
                    if (e.key === "Escape") { setAddingScreen(false); setNewScreenName(""); }
                  }}
                  placeholder="Screen name..."
                  className="border border-[rgba(255,255,255,0.12)] rounded-[6px] px-2.5 py-1 text-sm text-[#ededed] placeholder:text-[#555555] bg-[#111111] focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299] focus-visible:outline-offset-2"
                  style={{ width: "160px", fontSize: "13px", letterSpacing: "-0.1px" }}
                />
                <Button variant="black-pill" size="sm" onClick={handleAddScreen} disabled={!newScreenName.trim()}>
                  Add
                </Button>
                <Button variant="glass-dark" size="sm" onClick={() => { setAddingScreen(false); setNewScreenName(""); }}>
                  Cancel
                </Button>
              </div>
            ) : (
              <Button variant="glass-dark" size="sm" onClick={() => setAddingScreen(true)}>
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                  <path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                Add screen
              </Button>
            )}
            <Button variant="black-pill" size="sm" onClick={handleExportFlow}>
              {exported ? (
                <span className="flex items-center gap-1.5">
                  <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                    <path d="M2 6l2.5 2.5L10 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Exported!
                </span>
              ) : "Export flow"}
            </Button>
          </div>
        </div>

        {/* Flow + AI panel */}
        <div className="flex flex-1 overflow-hidden">
          {/* ReactFlow canvas */}
          <main className="flex-1 relative">
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              nodeTypes={nodeTypes}
              fitView
              fitViewOptions={{ padding: 0.2 }}
              proOptions={{ hideAttribution: true }}
              style={{ background: "#111111" }}
            >
              <Background variant={BackgroundVariant.Dots} gap={24} size={1} color="rgba(255,255,255,0.08)" />
              <Controls
                style={{ boxShadow: "none", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "8px", overflow: "hidden" }}
              />
              <MiniMap
                style={{ border: "1px solid rgba(255,255,255,0.08)", borderRadius: "8px" }}
                maskColor="rgba(0,0,0,0.4)"
                nodeColor="rgba(255,255,255,0.12)"
              />
            </ReactFlow>
          </main>

          {/* AI suggestions panel */}
          <aside
            className="w-72 shrink-0 border-l border-[rgba(255,255,255,0.06)] bg-[#141414] flex flex-col overflow-hidden"
            aria-label="AI flow suggestions"
          >
            <div className="px-4 py-3 border-b border-[rgba(255,255,255,0.06)] flex items-center gap-2">
              <span className="text-[#ededed]" style={{ fontSize: "13px", fontWeight: 540, letterSpacing: "-0.2px" }}>
                AI Suggestions
              </span>
              {pendingSuggestions.length > 0 && (
                <span
                  className="bg-[#18e299] text-[#0d0d0d] rounded-full px-1.5 py-0.5 leading-none"
                  style={{ fontSize: "10px", fontWeight: 540 }}
                >
                  {pendingSuggestions.length}
                </span>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
              {suggestions.map((s) => (
                <div
                  key={s.id}
                  className={`border rounded-[8px] p-3 flex flex-col gap-2.5 transition-colors ${
                    s.accepted === true
                      ? "border-[rgba(34,197,94,0.3)] bg-[rgba(34,197,94,0.08)]"
                      : s.accepted === false
                      ? "border-[rgba(255,255,255,0.04)] bg-[rgba(255,255,255,0.02)] opacity-40"
                      : "border-[rgba(255,255,255,0.08)] hover:border-[rgba(255,255,255,0.15)]"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 bg-[rgba(255,255,255,0.08)] rounded-[4px] text-[#ededed]" style={{ fontSize: "11px", fontWeight: 450, letterSpacing: "-0.05px" }}>
                      {s.from}
                    </span>
                    <svg width="16" height="8" viewBox="0 0 16 8" fill="none" aria-hidden="true">
                      <path d="M0 4h13M10 1l3 3-3 3" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className="px-2 py-0.5 bg-[rgba(255,255,255,0.08)] rounded-[4px] text-[#ededed]" style={{ fontSize: "11px", fontWeight: 450, letterSpacing: "-0.05px" }}>
                      {s.to}
                    </span>
                    <span
                      className="ml-auto px-1.5 py-0.5 rounded-full bg-[rgba(255,255,255,0.08)] text-[#888888]"
                      style={{ fontSize: "9px", fontWeight: 540, letterSpacing: "0.3px", fontFamily: "var(--font-mono, monospace)", textTransform: "uppercase" }}
                    >
                      {s.label}
                    </span>
                  </div>

                  <p className="text-[#888888]" style={{ fontSize: "11px", fontWeight: 320, letterSpacing: "-0.05px", lineHeight: 1.5 }}>
                    {s.reason}
                  </p>

                  {s.accepted === null && (
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => handleSuggestion(s.id, true)}
                        className="flex-1 py-1.5 bg-[#ededed] text-[#0d0d0d] rounded-full text-center transition-colors hover:opacity-90 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299] focus-visible:outline-offset-2"
                        style={{ fontSize: "11px", fontWeight: 450, letterSpacing: "-0.05px" }}
                      >
                        Accept
                      </button>
                      <button
                        onClick={() => handleSuggestion(s.id, false)}
                        className="flex-1 py-1.5 bg-[rgba(255,255,255,0.08)] text-[#ededed] rounded-full text-center transition-colors hover:bg-[rgba(255,255,255,0.12)] focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299] focus-visible:outline-offset-2"
                        style={{ fontSize: "11px", fontWeight: 450, letterSpacing: "-0.05px" }}
                      >
                        Reject
                      </button>
                    </div>
                  )}

                  {s.accepted === true && (
                    <div className="flex items-center gap-1.5 text-green-600">
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                        <path d="M2 6l2.5 2.5L10 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <span style={{ fontSize: "11px", fontWeight: 450 }}>Accepted — edge added</span>
                    </div>
                  )}

                  {s.accepted === false && (
                    <div className="flex items-center gap-1.5 text-black/30">
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                        <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                      <span style={{ fontSize: "11px", fontWeight: 450 }}>Rejected</span>
                    </div>
                  )}
                </div>
              ))}

              {resolvedCount === suggestions.length && suggestions.length > 0 && (
                <div className="flex flex-col items-center gap-2 py-6 text-center">
                  <div className="w-8 h-8 rounded-full bg-[#18e299] flex items-center justify-center">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                      <path d="M3 7l2.5 2.5L11 4" stroke="#0d0d0d" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <p className="text-[#ededed]" style={{ fontSize: "12px", fontWeight: 450, letterSpacing: "-0.1px" }}>All suggestions resolved</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="border-t border-[rgba(255,255,255,0.06)] px-4 py-3">
              <button
                onClick={handleGenerateMore}
                disabled={generating || moreLoaded}
                className="w-full flex items-center justify-center gap-1.5 py-2 bg-[rgba(255,255,255,0.06)] hover:bg-[rgba(255,255,255,0.10)] text-[#ededed] rounded-full transition-colors disabled:opacity-50 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#18e299] focus-visible:outline-offset-2"
                style={{ fontSize: "12px", fontWeight: 450, letterSpacing: "-0.1px" }}
              >
                {generating ? (
                  <>
                    <svg className="animate-spin w-3 h-3" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                      <circle cx="6" cy="6" r="4.5" stroke="rgba(0,0,0,0.15)" strokeWidth="1.5" />
                      <path d="M6 1.5a4.5 4.5 0 014.5 4.5" stroke="black" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                    Generating...
                  </>
                ) : moreLoaded ? (
                  <>
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                      <path d="M2 6l2.5 2.5L10 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    {suggestions.length} suggestions loaded
                  </>
                ) : (
                  <>
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                      <path d="M6 1L7.5 5H11L8 7.5 9 11 6 9 3 11 4 7.5 1 5h3.5z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                    </svg>
                    Generate more suggestions
                  </>
                )}
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
