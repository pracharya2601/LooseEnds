"use client";

import * as React from "react";

export type GraphPredicate = {
  label: string;
  confidence?: number;
  context?: string;
  temporal?: string;
  timestamp?: string;
};
export type GraphTriplet = {
  source: string;
  sourceType: string;
  target: string;
  targetType: string;
  predicates: GraphPredicate[];
};

type Node = { key: string; label: string; type: string; x: number; y: number };
type Edge = {
  key: string;
  a: string;
  b: string;
  source: string;
  target: string;
  predicates: GraphPredicate[];
};

const W = 920;
const H = 640;
const CX = W / 2;
const CY = H / 2;

const TYPE_STYLE: Record<string, { fill: string; ring: string }> = {
  PERSON: { fill: "var(--color-sage-tint)", ring: "var(--color-sage)" },
  EVENT: { fill: "var(--color-conflict)", ring: "var(--color-conflict-ink)" },
  DOCUMENT: { fill: "var(--color-decision)", ring: "var(--color-decision-ink)" },
  CONCEPT: { fill: "var(--color-silence)", ring: "var(--color-silence-ink)" },
  PLACE: { fill: "var(--color-drift)", ring: "var(--color-drift-ink)" },
};
const DEFAULT_STYLE = {
  fill: "var(--color-cream-deep)",
  ring: "var(--color-ink-faint)",
};
const styleFor = (t: string) => TYPE_STYLE[t] ?? DEFAULT_STYLE;

const titleCase = (s: string) =>
  s.replace(/\b\w/g, (c) => c.toUpperCase());

function layout(triplets: GraphTriplet[]): { nodes: Node[]; edges: Edge[] } {
  const nodeMap = new Map<string, { label: string; type: string }>();
  const add = (name: string, type: string) => {
    const key = name.trim().toLowerCase();
    if (!key) return;
    if (!nodeMap.has(key)) nodeMap.set(key, { label: titleCase(name), type });
  };

  const edgeMap = new Map<string, Edge>();
  for (const t of triplets) {
    add(t.source, t.sourceType);
    add(t.target, t.targetType);
    const a = t.source.trim().toLowerCase();
    const b = t.target.trim().toLowerCase();
    if (!a || !b || a === b) continue;
    const ek = [a, b].sort().join("||");
    const existing = edgeMap.get(ek);
    if (existing) {
      existing.predicates.push(...t.predicates);
    } else {
      edgeMap.set(ek, {
        key: ek,
        a,
        b,
        source: a,
        target: b,
        predicates: [...t.predicates],
      });
    }
  }

  const edges = [...edgeMap.values()];
  const degree = new Map<string, number>();
  for (const e of edges) {
    degree.set(e.a, (degree.get(e.a) ?? 0) + 1);
    degree.set(e.b, (degree.get(e.b) ?? 0) + 1);
  }

  // Center = "maya" if present, else highest-degree node.
  const keys = [...nodeMap.keys()];
  const centerKey =
    keys.find((k) => k === "maya") ??
    keys.sort((x, y) => (degree.get(y) ?? 0) - (degree.get(x) ?? 0))[0];

  const adj = new Map<string, Set<string>>();
  for (const e of edges) {
    if (!adj.has(e.a)) adj.set(e.a, new Set());
    if (!adj.has(e.b)) adj.set(e.b, new Set());
    adj.get(e.a)!.add(e.b);
    adj.get(e.b)!.add(e.a);
  }

  const centerNeighbors = [...(adj.get(centerKey) ?? [])];
  const ring1 = keys.filter((k) => k !== centerKey && centerNeighbors.includes(k));
  const ring2 = keys.filter((k) => k !== centerKey && !centerNeighbors.includes(k));

  const pos = new Map<string, { x: number; y: number }>();
  pos.set(centerKey, { x: CX, y: CY });

  const angleOf = new Map<string, number>();
  const r1 = 215;
  ring1.forEach((k, i) => {
    const ang = (i / Math.max(1, ring1.length)) * Math.PI * 2 - Math.PI / 2;
    angleOf.set(k, ang);
    pos.set(k, { x: CX + r1 * Math.cos(ang), y: CY + r1 * Math.sin(ang) });
  });

  // Place ring2 near an anchor neighbor in ring1, else spread evenly.
  const r2 = 300;
  const anchored = new Map<string, string[]>();
  const loose: string[] = [];
  for (const k of ring2) {
    const anchor = [...(adj.get(k) ?? [])].find((n) => angleOf.has(n));
    if (anchor) {
      if (!anchored.has(anchor)) anchored.set(anchor, []);
      anchored.get(anchor)!.push(k);
    } else {
      loose.push(k);
    }
  }
  for (const [anchor, kids] of anchored) {
    const base = angleOf.get(anchor)!;
    kids.forEach((k, i) => {
      const spread = (i - (kids.length - 1) / 2) * 0.34;
      const ang = base + spread;
      pos.set(k, { x: CX + r2 * Math.cos(ang), y: CY + r2 * Math.sin(ang) });
    });
  }
  loose.forEach((k, i) => {
    const ang = (i / Math.max(1, loose.length)) * Math.PI * 2;
    pos.set(k, { x: CX + r2 * Math.cos(ang), y: CY + r2 * Math.sin(ang) });
  });

  // Round to integers — keeps server/client SVG attribute strings identical
  // (float cos/sin serializes with differing trailing digits otherwise).
  const nodes: Node[] = keys.map((k) => ({
    key: k,
    label: nodeMap.get(k)!.label,
    type: nodeMap.get(k)!.type,
    x: Math.round(pos.get(k)?.x ?? CX),
    y: Math.round(pos.get(k)?.y ?? CY),
  }));

  return { nodes, edges };
}

export function MemoryGraph({ triplets }: { triplets: GraphTriplet[] }) {
  const { nodes, edges } = React.useMemo(() => layout(triplets), [triplets]);
  const [selected, setSelected] = React.useState<string | null>(null);

  const nodeByKey = React.useMemo(
    () => new Map(nodes.map((n) => [n.key, n])),
    [nodes],
  );
  const touches = (e: Edge) =>
    selected != null && (e.a === selected || e.b === selected);

  const selectedEdges = selected
    ? edges.filter((e) => e.a === selected || e.b === selected)
    : [];
  const selectedNode = selected ? nodeByKey.get(selected) : null;

  const relationshipCount = edges.reduce(
    (n, e) => n + Math.max(1, e.predicates.length),
    0,
  );

  // Pan the whole graph so the selected node glides to the canvas center.
  const panX = selectedNode ? CX - selectedNode.x : 0;
  const panY = selectedNode ? CY - selectedNode.y : 0;

  return (
    <div className="grid h-full min-h-0 gap-5 lg:grid-cols-[1.7fr_1fr]">
      <div className="min-h-0 overflow-hidden rounded-2xl border border-line bg-paper/60 shadow-soft">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="xMidYMid meet"
          className="h-full w-full animate-fade"
          role="img"
          aria-label="Inferred memory graph"
          onClick={() => setSelected(null)}
        >
          <g
            style={{
              transform: `translate(${panX}px, ${panY}px)`,
              transition: "transform 0.55s var(--ease-exhale)",
            }}
          >
          {/* edges */}
          {edges.map((e) => {
            const a = nodeByKey.get(e.a)!;
            const b = nodeByKey.get(e.b)!;
            const active = touches(e);
            const dim = selected != null && !active;
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2;
            const label = e.predicates[0]?.label ?? "related to";
            return (
              <g
                key={e.key}
                opacity={dim ? 0.12 : 1}
                style={{ transition: "opacity 0.35s ease" }}
              >
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={active ? "var(--color-sage)" : "var(--color-line)"}
                  strokeWidth={active ? 2.2 : 1.3}
                  style={{ transition: "stroke 0.25s ease" }}
                />
                {active ? (
                  <text
                    x={mx}
                    y={my - 4}
                    textAnchor="middle"
                    className="select-none"
                    fontSize="12.5"
                    fill="var(--color-sage-deep)"
                    style={{ fontWeight: 500 }}
                  >
                    {label}
                  </text>
                ) : null}
              </g>
            );
          })}

          {/* nodes */}
          {nodes.map((n) => {
            const isCenter = n.key === "maya";
            const st = isCenter
              ? { fill: "var(--color-sage)", ring: "var(--color-sage-deep)" }
              : styleFor(n.type);
            const active = selected === n.key;
            const dim =
              selected != null &&
              !active &&
              !selectedEdges.some((e) => e.a === n.key || e.b === n.key);
            const r = isCenter ? 40 : 27;
            return (
              <g
                key={n.key}
                style={{ cursor: "pointer", transition: "opacity 0.35s ease" }}
                opacity={dim ? 0.3 : 1}
                onClick={(ev) => {
                  ev.stopPropagation();
                  setSelected((s) => (s === n.key ? null : n.key));
                }}
              >
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={r}
                  fill={st.fill}
                  stroke={st.ring}
                  strokeWidth={active ? 3 : isCenter ? 2.5 : 1.6}
                  style={{ transition: "stroke-width 0.2s ease" }}
                />
                <text
                  x={n.x}
                  y={isCenter ? n.y + 4 : n.y + r + 15}
                  textAnchor="middle"
                  fontSize={isCenter ? "15" : "13"}
                  fill={isCenter ? "var(--color-cream)" : "var(--color-ink)"}
                  className="select-none"
                  style={{ fontWeight: isCenter ? 600 : 500 }}
                >
                  {n.label}
                </text>
              </g>
            );
          })}
          </g>
        </svg>
      </div>

      {/* side panel */}
      <div className="min-h-0 overflow-y-auto rounded-2xl border border-line bg-paper/60 p-5 shadow-soft sm:p-6">
        {selectedNode ? (
          <div className="animate-fade">
            <p className="text-xs uppercase tracking-wide text-ink-faint">
              {selectedNode.type.toLowerCase()}
            </p>
            <h3 className="mt-0.5 font-serif text-2xl text-ink">
              {selectedNode.label}
            </h3>
            <p className="mt-1 text-sm text-ink-soft">
              {selectedEdges.length}{" "}
              {selectedEdges.length === 1 ? "connection" : "connections"} HydraDB
              inferred from the entries.
            </p>
            <ul className="mt-4 space-y-3">
              {selectedEdges.map((e) => {
                const other =
                  e.a === selected
                    ? nodeByKey.get(e.b)
                    : nodeByKey.get(e.a);
                return (
                  <li
                    key={e.key}
                    className="rounded-xl border border-line-soft bg-cream/40 p-3"
                  >
                    <div className="flex flex-wrap items-baseline gap-x-1.5 text-sm">
                      <span className="font-medium text-ink">
                        {selectedNode.label}
                      </span>
                      <span className="text-sage-deep">
                        {e.predicates[0]?.label ?? "related to"}
                      </span>
                      <span className="font-medium text-ink">
                        {other?.label}
                      </span>
                    </div>
                    {e.predicates[0]?.context ? (
                      <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">
                        “{e.predicates[0].context}”
                      </p>
                    ) : null}
                    <div className="mt-1.5 flex flex-wrap gap-x-3 text-[11px] text-ink-faint">
                      {e.predicates[0]?.temporal ? (
                        <span>{e.predicates[0].temporal}</span>
                      ) : null}
                      {typeof e.predicates[0]?.confidence === "number" ? (
                        <span>
                          {Math.round(e.predicates[0].confidence * 100)}% confident
                        </span>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
            <button
              onClick={() => setSelected(null)}
              className="mt-4 text-sm text-ink-faint underline-offset-4 hover:text-ink-soft hover:underline"
            >
              Clear selection
            </button>
          </div>
        ) : (
          <div>
            <h3 className="font-serif text-2xl text-ink">What Maya&apos;s memory knows</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              This isn&apos;t drawn by hand. HydraDB read Maya&apos;s entries and
              inferred the people, things, and feelings in them — and how they
              connect. Tap any node to see the evidence.
            </p>
            <div className="mt-5 flex gap-6">
              <div>
                <div className="font-serif text-3xl text-ink">{nodes.length}</div>
                <div className="text-xs text-ink-faint">entities</div>
              </div>
              <div>
                <div className="font-serif text-3xl text-ink">
                  {relationshipCount}
                </div>
                <div className="text-xs text-ink-faint">relationships</div>
              </div>
            </div>
            <div className="mt-5 space-y-1.5">
              {Object.entries({
                PERSON: "people",
                EVENT: "events",
                DOCUMENT: "things",
                CONCEPT: "feelings & ideas",
              }).map(([type, label]) => (
                <div key={type} className="flex items-center gap-2 text-sm">
                  <span
                    className="inline-block size-3 rounded-full"
                    style={{
                      background: styleFor(type).fill,
                      border: `1.5px solid ${styleFor(type).ring}`,
                    }}
                  />
                  <span className="text-ink-soft">{label}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
