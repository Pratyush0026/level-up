import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { wellnessApi } from "../../services/api";
import EnergyTrendChart from "./EnergyTrendChart";
import "./EnergyTrend.css";

const RANGES = [
  { days: 7, label: "Last 7 days" },
  { days: 30, label: "Last month" },
];

export default function EnergyTrend({ initialTrend }) {
  const [range, setRange] = useState(7);
  const [fetchedDays, setFetchedDays] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // A fresh trend from a just-submitted check-in matches the default
  // 7-day range it was computed with — use it as-is, no refetch needed.
  const usingInitialTrend = !!initialTrend && range === 7;

  useEffect(() => {
    if (usingInitialTrend) return;

    wellnessApi
      .getTrend(range)
      .then((res) => {
        if (res.success) setFetchedDays(res.trend);
      })
      .catch((err) => console.error("Failed to load energy trend", err));
  }, [range, usingInitialTrend]);

  const days = usingInitialTrend ? initialTrend : fetchedDays;

  useEffect(() => {
    if (!menuOpen) return;

    const handleOutsideClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [menuOpen]);

  const activeRange = RANGES.find((r) => r.days === range);

  return (
    <section className="energy-trend">
      <div className="energy-trend__header">
        <h2 className="energy-trend__title">Energy Trend</h2>

        <div className="energy-trend__range-wrap" ref={menuRef}>
          <button
            type="button"
            className="energy-trend__range"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {activeRange.label}
            <ChevronDown size={14} />
          </button>

          {menuOpen && (
            <div className="energy-trend__range-menu">
              {RANGES.map((r) => (
                <button
                  key={r.days}
                  type="button"
                  className={`energy-trend__range-option ${r.days === range ? "is-active" : ""}`}
                  onClick={() => {
                    setRange(r.days);
                    setMenuOpen(false);
                  }}
                >
                  {r.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {days && <EnergyTrendChart days={days} />}
    </section>
  );
}
