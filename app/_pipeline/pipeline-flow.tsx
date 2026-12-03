"use client";

import "@xyflow/react/dist/base.css";

import {
  Background,
  BackgroundVariant,
  EdgeLabelRenderer,
  getBezierPath,
  Handle,
  Position,
  ReactFlow,
  type Edge,
  type EdgeProps,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "runeicons-react/icons/RotateCcw";
import type { RunResults, Stop } from "./run-results";
import { EndCard, Glyph, PhaseTag, StepCard } from "./step-card";
import TypeOnView from "./type-on-view";
import { END_STATES, PHASES, STEPS, type Phase, type Step } from "./steps";

/* Layout, in canvas pixels at zoom 1. */
const CARD_W = 292;
const CARD_GAP = 56;
const GROUP_PAD_X = 22;
const GROUP_PAD_TOP = 78;
const GROUP_GAP = 76;
/* Space before the first group and after the end states. */
const MARGIN_X = 64;
/* Height the canvas needs, including room for an opened card. */
const CANVAS_H = 740;
/* How far the whole diagram is enlarged on tall enough screens. */
const MAX_SCALE = 1.3;
/* Room above the groups for the "Pipeline" heading. */
const GROUP_Y = 136;
/* Groups hug the closed cards; an open card may grow past the bottom edge. */
const GROUP_H = 490;
const TITLE_Y = GROUP_Y - 108;
/* Middle of what is on screen with every card closed (heading to group
   bottom). This is what sits at the centre of the screen; the space below
   it is only for opened cards. */
const VISIBLE_MID = (TITLE_Y + GROUP_Y + GROUP_H) / 2;
/* Centre of a card's header row, where the connectors attach. */
const HANDLE_Y = 26;
const END_W = 316;

/* Vercel blue, for the connectors only; everything else is black and white. */
const BLUE = "#0070f3";

type DrawEdge = Edge<{ dashed?: boolean }, "draw">;

/**
 * A connector that draws itself as the pipeline scrolls. The track sets
 * --reveal to the canvas x position the drawing has reached; each edge
 * works out from it how much of itself to show, so nothing re-renders
 * while scrolling. A grey path underneath shows the route before it fills.
 */
function DrawEdgeView({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  label,
  data,
}: EdgeProps<DrawEdge>) {
  const [path, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  });
  const span = Math.max(1, targetX - sourceX);
  const drawn = `clamp(0, (var(--reveal, 0) - ${sourceX}) / ${span}, 1)`;
  const dash = data?.dashed ? "6 8" : undefined;
  const maskId = `draw-${id}`;

  return (
    <>
      <path d={path} fill="none" style={{ stroke: "var(--color-neutral-200)" }} strokeWidth={3.5} strokeDasharray={dash} />
      {/* The mask reveals the blue path from its start, so dashed lines keep their dashes. */}
      <mask id={maskId} maskUnits="userSpaceOnUse" x={-1e4} y={-1e4} width={4e4} height={4e4}>
        <path
          d={path}
          fill="none"
          stroke="#fff"
          strokeWidth={8}
          pathLength={1}
          strokeDasharray="1 1"
          style={{ strokeDashoffset: `calc(1 - ${drawn})` }}
        />
      </mask>
      <path
        d={path}
        fill="none"
        stroke={BLUE}
        strokeWidth={3.5}
        strokeLinecap="round"
        strokeDasharray={dash}
        mask={`url(#${maskId})`}
      />
      {label && (
        <EdgeLabelRenderer>
          <div
            className="pointer-events-none absolute rounded-full bg-white px-2.5 py-1 text-[12px] font-medium whitespace-nowrap text-neutral-900 ring-1 ring-neutral-300"
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              opacity: `clamp(0, (var(--reveal, 0) - ${labelX}) / 40 + 1, 1)`,
            }}
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

const edgeTypes = { draw: DrawEdgeView };

type PhaseNode = Node<{ phase: Phase; index: number }, "phase">;
type StepNode = Node<
  { step: Step; stops: Stop[]; first: boolean; last: boolean },
  "step"
>;
type EndNode = Node<{ kind: "accepted" | "rejected"; count: number }, "end">;
type TitleNode = Node<Record<string, never>, "title">;
type FlowNode = PhaseNode | StepNode | EndNode | TitleNode;

function PipelineTitle() {
  return (
    <h2 className="font-sans text-[76px] leading-none font-semibold tracking-[-0.04em] whitespace-nowrap text-neutral-900">
      <TypeOnView text="Pipeline" />
    </h2>
  );
}

function PhaseGroup({ data: { phase, index } }: NodeProps<PhaseNode>) {
  return (
    <div className="relative h-full w-full rounded-xl border border-dashed border-neutral-300 bg-white/60">
      <div className="absolute inset-x-6 top-5 flex items-center gap-3">
        <PhaseTag index={index} />
        <h3 className="font-display text-[22px] leading-none tracking-[-0.01em] text-neutral-900">
          {phase.name}
        </h3>
        {phase.note && (
          <span className="truncate text-[13px] text-neutral-500">{phase.note}</span>
        )}
        {phase.id === "prove" && (
          <span className="ml-auto flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[12.5px] text-neutral-700 ring-1 ring-black/10">
            <Glyph size={13}>
              <RotateCcw />
            </Glyph>
            Any check fails → the AI gets the exact error, up to 2 repairs
          </span>
        )}
      </div>
    </div>
  );
}

const handleClass =
  "!size-[12px] !rounded-full !border-0 !min-w-0 !min-h-0 !cursor-default";

function StepNodeView({ data: { step, stops, first, last } }: NodeProps<StepNode>) {
  return (
    <>
      <Handle
        type="target"
        position={Position.Left}
        id="in"
        className={handleClass}
        style={{
          top: HANDLE_Y,
          background: BLUE,
          visibility: first ? "hidden" : undefined,
        }}
      />
      <StepCard step={step} stops={stops} className="w-[292px]" />
      {last ? (
        <>
          <Handle
            type="source"
            position={Position.Right}
            id="pass"
            className={handleClass}
            style={{ top: HANDLE_Y - 8, background: BLUE }}
          />
          <Handle
            type="source"
            position={Position.Right}
            id="fail"
            className={handleClass}
            style={{ top: HANDLE_Y + 8, background: BLUE }}
          />
        </>
      ) : (
        <Handle
          type="source"
          position={Position.Right}
          id="out"
          className={handleClass}
          style={{ top: HANDLE_Y, background: BLUE }}
        />
      )}
    </>
  );
}

function EndNodeView({ data: { kind, count } }: NodeProps<EndNode>) {
  return (
    <>
      <Handle
        type="target"
        position={Position.Left}
        id="in"
        className={handleClass}
        style={{
          top: HANDLE_Y,
          background: BLUE,
        }}
      />
      <EndCard kind={kind} count={count} {...END_STATES[kind]} className="w-[316px]" />
    </>
  );
}

const nodeTypes = { title: PipelineTitle, phase: PhaseGroup, step: StepNodeView, end: EndNodeView };

function buildGraph(results: RunResults) {
  const nodes: FlowNode[] = [];
  const edges: Edge[] = [];
  let x = MARGIN_X;
  nodes.push({
    id: "title",
    type: "title",
    position: { x: MARGIN_X + 4, y: TITLE_Y },
    data: {},
    selectable: false,
  });

  PHASES.forEach((phase, index) => {
    const steps = STEPS.filter((s) => s.phase === phase.id);
    const width = GROUP_PAD_X * 2 + steps.length * CARD_W + (steps.length - 1) * CARD_GAP;
    nodes.push({
      id: `phase-${phase.id}`,
      type: "phase",
      position: { x, y: GROUP_Y },
      width,
      height: GROUP_H,
      data: { phase, index },
      selectable: false,
      zIndex: 0,
    });
    steps.forEach((step, i) => {
      nodes.push({
        id: step.id,
        type: "step",
        parentId: `phase-${phase.id}`,
        position: { x: GROUP_PAD_X + i * (CARD_W + CARD_GAP), y: GROUP_PAD_TOP },
        data: {
          step,
          stops: results.stops[step.id] ?? [],
          first: step.id === STEPS[0].id,
          last: step.id === STEPS.at(-1)!.id,
        },
        zIndex: 1,
      });
    });
    x += width + GROUP_GAP;
  });

  const endX = x - GROUP_GAP + 110;
  nodes.push(
    {
      id: "accepted",
      type: "end",
      position: { x: endX, y: GROUP_Y + 24 },
      data: { kind: "accepted", count: results.accepted },
      zIndex: 1,
    },
    {
      id: "rejected",
      type: "end",
      position: { x: endX, y: GROUP_Y + 280 },
      data: { kind: "rejected", count: results.rejected },
      zIndex: 1,
    },
  );

  STEPS.slice(1).forEach((step, i) => {
    edges.push({
      id: `${STEPS[i].id}-${step.id}`,
      type: "draw",
      source: STEPS[i].id,
      sourceHandle: "out",
      target: step.id,
      targetHandle: "in",
    });
  });
  const last = STEPS.at(-1)!.id;
  edges.push(
    {
      id: `${last}-accepted`,
      type: "draw",
      source: last,
      sourceHandle: "pass",
      target: "accepted",
      targetHandle: "in",
      label: "Passes every check",
    },
    {
      id: `${last}-rejected`,
      type: "draw",
      source: last,
      sourceHandle: "fail",
      target: "rejected",
      targetHandle: "in",
      label: "Fails a check",
      data: { dashed: true },
    },
  );

  return { nodes, edges, width: endX + END_W + MARGIN_X };
}

/**
 * The pipeline drawn with React Flow. When the section reaches the top of
 * the screen it pins, and scrolling down moves the canvas sideways: one
 * pixel of page scroll is one pixel of horizontal travel. React Flow's own
 * panning and zooming are off, so the page scroll is never captured.
 */
export default function PipelineFlow({ results }: { results: RunResults }) {
  const [{ nodes, edges, width }] = useState(() => buildGraph(results));
  const sectionRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<{ w: number; h: number } | null>(null);

  /* Draw the canvas larger than its layout size, as big as the screen height
     allows (an opened card must still fit), up to MAX_SCALE. */
  const scale = frame
    ? Math.min(MAX_SCALE, (frame.h / 2 - 12) / (CANVAS_H - VISIBLE_MID), (frame.h - 24) / CANVAS_H)
    : 1;
  const trackW = width * scale;
  const distance = frame ? Math.max(0, trackW - frame.w) : 0;

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry.contentRect;
      /* Hidden on phones (display: none) it measures 0; keep it unmeasured. */
      setFrame(w && h ? { w, h } : null);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !frame) return;
    let raf = 0;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      raf = 0;
      const travelled = Math.min(distance, Math.max(0, -section.getBoundingClientRect().top));
      const track = trackRef.current;
      if (track) {
        track.style.transform = `translateX(${-travelled}px)`;
        /* The tip of the blue line rides across the screen as you scroll:
           a quarter of the way in at the start, at the right edge at the end,
           so every connector draws while it is in view. Canvas units. */
        const progress = distance ? travelled / distance : 1;
        const tip = (travelled + frame.w * (0.25 + 0.75 * progress)) / scale;
        track.style.setProperty("--reveal", String(still.matches ? width : tip));
      }
      if (barRef.current)
        barRef.current.style.transform = `scaleX(${distance ? travelled / distance : 0})`;
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
    };
  }, [frame, distance, width, scale]);

  /* Keyboard focus on a card off to the side scrolls the page to bring it in. */
  const onFocusCapture = (e: React.FocusEvent<HTMLDivElement>) => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track || !frame) return;
    const x = e.target.getBoundingClientRect().left - track.getBoundingClientRect().left;
    const travelled = Math.min(distance, Math.max(0, x - frame.w * 0.3));
    const sectionTop = window.scrollY + section.getBoundingClientRect().top;
    window.scrollTo({ top: sectionTop + travelled, behavior: "instant" });
  };

  const viewport = {
    x: 0,
    y: frame ? frame.h / 2 - VISIBLE_MID * scale : 0,
    zoom: scale,
  };

  return (
    <section
      ref={sectionRef}
      aria-label="How Tessera builds and checks a task"
      className="page-column relative mx-auto w-full max-w-[1340px] bg-(--band)"
      style={{ height: frame ? frame.h + distance : `calc(100svh + ${width}px)` }}
    >
      <div ref={frameRef} className="sticky top-0 h-svh overflow-clip">
        <div
          ref={trackRef}
          onFocusCapture={onFocusCapture}
          className="pipeline-flow h-full will-change-transform"
          style={{ width: trackW }}
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            viewport={viewport}
            minZoom={0.3}
            maxZoom={MAX_SCALE}
            panOnDrag={false}
            panOnScroll={false}
            zoomOnScroll={false}
            zoomOnPinch={false}
            zoomOnDoubleClick={false}
            preventScrolling={false}
            nodesDraggable={false}
            nodesConnectable={false}
            nodesFocusable={false}
            edgesFocusable={false}
            elementsSelectable={false}
            disableKeyboardA11y
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={18}
              size={1.3}
              color="var(--color-neutral-300)"
              bgColor="var(--band)"
            />
          </ReactFlow>
        </div>

        {/* How far along the pipeline the reader is. */}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-neutral-200">
          <div ref={barRef} className="h-full origin-left [transform:scaleX(0)] bg-neutral-900" />
        </div>
      </div>
    </section>
  );
}
