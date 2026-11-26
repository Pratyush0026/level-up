import "./ComingSoonBadge.css";

// Small pill used to flag features that are previewable but not fully
// wired up yet (e.g. hackathon demo teasers) — keeps that distinction
// visible wherever it's used instead of quietly shipping a dead end.
export default function ComingSoonBadge({ className = "" }) {
  return <span className={`coming-soon-badge ${className}`.trim()}>Coming soon</span>;
}
