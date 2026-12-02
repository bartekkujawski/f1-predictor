import type { SessionScore } from "../scoring/session-score";

// A Session Score in words: its points and Exact Hits.
export const SessionScoreView = ({ score, className = "" }: { score: SessionScore; className?: string }) => (
  <p className={`tabular-nums ${className}`}>
    {score.points} points, {score.exactHits} {score.exactHits === 1 ? "Exact Hit" : "Exact Hits"}
  </p>
);
