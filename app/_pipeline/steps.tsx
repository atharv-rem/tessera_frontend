import type { ReactNode } from "react";
import { ClipboardList } from "runeicons-react/icons/ClipboardList";
import { Code } from "runeicons-react/icons/Code";
import { CircleCheck } from "runeicons-react/icons/CircleCheck";
import { EyeOff } from "runeicons-react/icons/EyeOff";
import { FilePen } from "runeicons-react/icons/FilePen";
import { Funnel } from "runeicons-react/icons/Funnel";
import { GitCommitHorizontal } from "runeicons-react/icons/GitCommitHorizontal";
import { History } from "runeicons-react/icons/History";
import { Map } from "runeicons-react/icons/Map";
import { Package } from "runeicons-react/icons/Package";
import { Repeat } from "runeicons-react/icons/Repeat";
import { Search } from "runeicons-react/icons/Search";
import { Zap } from "runeicons-react/icons/Zap";

export type PhaseId = "create" | "prove" | "package" | "challenge";

export type StepId =
  | "map"
  | "task"
  | "key"
  | "pre"
  | "g1"
  | "g5"
  | "g2"
  | "g3"
  | "g4"
  | "g6"
  | "harbor"
  | "n1"
  | "g7";

export type Phase = {
  id: PhaseId;
  name: string;
  note?: string;
};

export type Step = {
  id: StepId;
  phase: PhaseId;
  /** Gate code shown as a badge, e.g. "G5". */
  code?: string;
  title: string;
  question: string;
  detail: ReactNode;
  /** One fact pulled out of the detail, shown on the card face. */
  fact?: { label: string; value: ReactNode };
  model?: string;
  Icon: (props: { size?: number }) => ReactNode;
};

export const WRITER_MODEL = "gpt-6.1-terra";
export const SOLVER_MODEL = "gpt-6.1-sol";

/* The diagram is black and white only; phases are told apart by label. */
export const PHASES: Phase[] = [
  { id: "create", name: "Create" },
  {
    id: "prove",
    name: "Prove",
    note: "Cheapest checks first; stops at the first failure",
  },
  { id: "package", name: "Package" },
  { id: "challenge", name: "Challenge" },
];

const C = ({ children }: { children: ReactNode }) => (
  <code className="rounded bg-black/[0.06] px-1 py-px font-mono text-[0.92em]">
    {children}
  </code>
);

export const STEPS: Step[] = [
  {
    id: "map",
    phase: "create",
    title: "Map the repo",
    question: "Where can a new feature go?",
    detail: (
      <>
        Reads the source of <C>pallets/click</C> 8.5.1 at a pinned commit and
        builds a grid of module × kind of behaviour × partner module. Each task
        comes from a different cell, so tasks don&apos;t repeat each other.
      </>
    ),
    fact: { label: "Repo", value: <C>pallets/click 8.5.1</C> },
    Icon: Map,
  },
  {
    id: "task",
    phase: "create",
    title: "Write the task",
    question: "What should the agent build?",
    detail: (
      <>
        An AI writes <C>instruction.md</C>, the only file the agent under test
        ever sees. It states every function name, signature and error message,
        but gives no hints about how to implement them.
      </>
    ),
    fact: { label: "Writes", value: <C>instruction.md</C> },
    model: WRITER_MODEL,
    Icon: FilePen,
  },
  {
    id: "key",
    phase: "create",
    title: "Write the answer key",
    question: "What does a correct solution look like?",
    detail: (
      <>
        The AI writes a reference solution (<C>reference.patch</C>) and feature
        tests, with each test tagged to a requirement (AC1, AC2, …).
      </>
    ),
    fact: { label: "Writes", value: <C>reference.patch</C> },
    model: WRITER_MODEL,
    Icon: Code,
  },
  {
    id: "pre",
    phase: "prove",
    title: "Pre-checks",
    question: "Is this task real, safe and shaped right?",
    detail: (
      <>
        Rejects security exploit work, solutions with no real code, and tests
        that use the network, sleep or private names. Then it runs the tests on
        unchanged Click: at least 80% must fail. If fewer than 50% fail, the
        feature probably already exists, so the task is dropped immediately.
      </>
    ),
    fact: { label: "Tests failing on Click", value: "≥ 80%" },
    Icon: Funnel,
  },
  {
    id: "g1",
    phase: "prove",
    code: "G1",
    title: "Applies cleanly",
    question: "Is the solution a valid patch?",
    detail: (
      <>
        <C>git apply --check</C> plus a Python syntax check.
      </>
    ),
    fact: { label: "Runs", value: <C>git apply --check</C> },
    Icon: GitCommitHorizontal,
  },
  {
    id: "g5",
    phase: "prove",
    code: "G5",
    title: "Requirements tested",
    question: "Do the instructions and tests match?",
    detail: (
      <>
        Every requirement has a test, every test belongs to a requirement, and
        every error message the tests check appears in the instructions.
      </>
    ),
    fact: { label: "Matches", value: "requirement ↔ test" },
    Icon: ClipboardList,
  },
  {
    id: "g2",
    phase: "prove",
    code: "G2",
    title: "Fail → pass",
    question: "Do the tests fail before the feature exists, and pass after?",
    detail: (
      <>
        The tests must fail cleanly without the solution (a wrong result, not a
        crash) and pass with it.
      </>
    ),
    fact: { label: "Without → with", value: "fail → pass" },
    Icon: CircleCheck,
  },
  {
    id: "g3",
    phase: "prove",
    code: "G3",
    title: "No regressions",
    question: "Does anything that worked before break?",
    detail: <>All 2,434 existing Click tests must still pass with the solution.</>,
    fact: { label: "Existing tests", value: "2,434" },
    Icon: History,
  },
  {
    id: "g4",
    phase: "prove",
    code: "G4",
    title: "Not flaky",
    question: "Same result every time?",
    detail: <>The feature tests run 3 times and must give identical results.</>,
    fact: { label: "Runs", value: "3×" },
    Icon: Repeat,
  },
  {
    id: "g6",
    phase: "prove",
    code: "G6",
    title: "Mutation testing",
    question: "Would the tests catch a broken solution?",
    detail: (
      <>
        Plants small deliberate bugs (&ldquo;mutants&rdquo;) in the
        solution&apos;s code, for example flipping <C>==</C> to <C>!=</C> or
        removing a <C>raise</C>. At least 70% of them must be caught.
      </>
    ),
    fact: { label: "Mutants caught", value: "≥ 70%" },
    Icon: Zap,
  },
  {
    id: "harbor",
    phase: "package",
    title: "Official Harbor check",
    question: "Does it grade correctly the way the judges grade?",
    detail: (
      <>
        Builds the official Harbor 0.25 package and runs it in Docker. Doing
        nothing must score 0.0 (<C>nop</C>), and the reference solution must
        score 1.0 (<C>oracle</C>).
      </>
    ),
    fact: { label: "nop / oracle", value: "0.0 / 1.0" },
    Icon: Package,
  },
  {
    id: "n1",
    phase: "challenge",
    code: "N1",
    title: "Genuinely new",
    question: "Has Click already built this?",
    detail: (
      <>
        Fetches Click&apos;s latest code and confirms the feature isn&apos;t
        there and the tests still fail against it.
      </>
    ),
    fact: { label: "Checked against", value: "latest Click" },
    Icon: Search,
  },
  {
    id: "g7",
    phase: "challenge",
    code: "G7",
    title: "Blind solve",
    question: "Can an AI solve it from the instructions alone?",
    detail: (
      <>
        A separate AI model gets only <C>instruction.md</C> and the relevant
        source files: no tests, no answer. It has 2 attempts. If it fails, an
        audit decides whether the task was unfair, and an unfair task is fixed
        or rejected.
      </>
    ),
    fact: { label: "Attempts", value: "2" },
    model: SOLVER_MODEL,
    Icon: EyeOff,
  },
];

export const phaseOf = (id: PhaseId) => PHASES.find((p) => p.id === id)!;
export const stepNumber = (id: StepId) => STEPS.findIndex((s) => s.id === id) + 1;

export const END_STATES = {
  accepted: {
    title: "Accepted",
    detail:
      "Packaged as a Harbor task and checked against every other accepted task so that no two test the same behaviour.",
  },
  rejected: {
    title: "Rejected",
    detail: "Logged with the exact check that stopped it and why.",
  },
};
