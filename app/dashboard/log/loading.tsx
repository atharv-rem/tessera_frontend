import { Bone, HeaderSkeleton, PageSkeleton } from "../_components/skeletons";

export default function Loading() {
  return (
    <PageSkeleton label="Loading the run log">
      <HeaderSkeleton title="Run log" meta />
      {/* The log viewer's frame: a toolbar, a pane as tall as the real one, and a footer. */}
      <div className="flex w-full min-w-0 flex-col overflow-hidden rounded-2xl border bg-card">
        <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5">
          {[0, 1, 2, 3].map((i) => (
            <Bone key={i} className="h-7 w-20" />
          ))}
          <Bone className="h-8 min-w-[180px] flex-1" />
        </div>
        <div className="h-[calc(100svh-19rem)] min-h-[320px] overflow-hidden py-1">
          {Array.from({ length: 40 }, (_, i) => (
            <div key={i} className="flex h-6 items-center gap-4 px-3">
              <Bone className="h-2.5 w-8 flex-none" />
              <Bone className="h-2.5 w-10 flex-none" />
              <Bone className="h-2.5" style={{ width: `${30 + ((i * 17) % 50)}%` }} />
            </div>
          ))}
        </div>
        <div className="flex h-9 items-center justify-end border-t px-3">
          <Bone className="w-24" />
        </div>
      </div>
    </PageSkeleton>
  );
}
