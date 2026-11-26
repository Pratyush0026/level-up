import "./EnergyTrendChart.css";

// Same no-library approach as Sparkline.jsx, scaled up with axes, an
// average reference line, and a highlighted "today" point.
const CHART_SIZE = 100; // square viewBox in percentage units — see below
const Y_AXIS_LABELS = [100, 75, 50, 25, 0];

function toPoints(days) {
  return days.map((day, i) => ({
    x: (i / (days.length - 1)) * CHART_SIZE,
    y: CHART_SIZE - day.energyScore,
  }));
}

// "YYYY-MM-DD" parsed as a local date — new Date(isoDateString) treats a
// bare date as UTC midnight, which can render as the previous day once
// converted to a timezone behind UTC.
function parseLocalDate(isoDate) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day);
}

const MAX_X_AXIS_LABELS = 6;

// Weekday labels (Mon, Tue, ...) read fine across a 7-day week, but the
// same labels repeat 4x over a 30-day month and stop being useful — and
// showing all 30 would overlap on a phone screen anyway. So: <=7 days
// shows every weekday label; longer ranges switch to sparse date labels
// ("Jul 5"), evenly spaced, always including the first and last day.
function buildXAxisLabels(days) {
  if (days.length <= 7) return days.map((d) => d.label);

  const step = Math.ceil(days.length / MAX_X_AXIS_LABELS);
  return days.map((d, i) => {
    const isEdge = i === 0 || i === days.length - 1;
    if (!isEdge && i % step !== 0) return "";
    return parseLocalDate(d.date).toLocaleDateString("en-US", { day: "numeric", month: "short" });
  });
}

// Catmull-Rom -> cubic Bezier smoothing so the trend reads as a curve
// rather than a sharp zigzag, while still passing exactly through every
// real data point (no faked/interpolated values).
function buildSmoothPath(points) {
  if (points.length < 2) return "";

  let path = `M${points[0].x},${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    path += ` C${cp1x},${cp1y} ${cp2x},${cp2y} ${p2.x},${p2.y}`;
  }
  return path;
}

export default function EnergyTrendChart({ days }) {
  const points = toPoints(days);
  const linePath = buildSmoothPath(points);
  const areaPath = `${linePath} L${CHART_SIZE},${CHART_SIZE} L0,${CHART_SIZE} Z`;

  const average = days.reduce((sum, d) => sum + d.energyScore, 0) / days.length;
  const averageY = CHART_SIZE - average;

  const last = points[points.length - 1];
  const lastScore = days[days.length - 1].energyScore;
  const xAxisLabels = buildXAxisLabels(days);

  return (
    <div className="energy-chart">
      <div className="energy-chart__plot">
        <div className="energy-chart__y-axis">
          {Y_AXIS_LABELS.map((label) => (
            <span key={label}>{label}%</span>
          ))}
        </div>

        <div className="energy-chart__svg-wrap">
          <svg
            className="energy-chart__svg"
            viewBox={`0 0 ${CHART_SIZE} ${CHART_SIZE}`}
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="energy-chart-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6D70E8" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#6D70E8" stopOpacity="0" />
              </linearGradient>
            </defs>

            <line
              x1="0"
              y1={averageY}
              x2={CHART_SIZE}
              y2={averageY}
              stroke="#C7C8D9"
              strokeWidth="1"
              strokeDasharray="3 3"
              vectorEffect="non-scaling-stroke"
            />
            <path d={areaPath} fill="url(#energy-chart-fill)" stroke="none" />
            <path
              d={linePath}
              fill="none"
              stroke="#5457DF"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          <div
            className="energy-chart__dot"
            style={{ left: `${last.x}%`, top: `${last.y}%` }}
          />
          <div
            className="energy-chart__bubble"
            style={{ left: `${last.x}%`, top: `${last.y}%` }}
          >
            {lastScore}%
          </div>
        </div>
      </div>

      <div className="energy-chart__x-axis">
        {days.map((day, i) => (
          <span key={day.date}>{xAxisLabels[i]}</span>
        ))}
      </div>
    </div>
  );
}
