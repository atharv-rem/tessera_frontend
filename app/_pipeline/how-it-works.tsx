import PipelineFlow from "./pipeline-flow";
import PipelineTimeline from "./pipeline-timeline";
import { getRunResults } from "./run-results";

/**
 * The task pipeline: a pinned, sideways-scrolling canvas on wider screens
 * and a vertical timeline on phones.
 */
export default function HowItWorks() {
  const results = getRunResults();
  return (
    <>
      <div className="hidden md:block">
        <PipelineFlow results={results} />
      </div>
      <div className="page-column mx-auto w-full max-w-[1340px] md:hidden">
        <PipelineTimeline results={results} />
      </div>
    </>
  );
}
