import DesktopPipeline from "./desktop-pipeline";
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
        <DesktopPipeline results={results} />
      </div>
      <div className="w-full md:hidden">
        <PipelineTimeline results={results} />
      </div>
    </>
  );
}
