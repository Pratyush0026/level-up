import { useEffect, useState } from "react";
import { wellnessApi } from "../../services/api";
import "./WellnessCheckIn.css";

// ── Icon imports — drop your Figma SVGs into src/assets/icons/ ──
import moodBadIcon from "../../assets/icons/mood-bad.svg";
import moodLowIcon from "../../assets/icons/mood-low.svg";
import moodOkayIcon from "../../assets/icons/mood-okay.svg";
import moodGoodIcon from "../../assets/icons/mood-good.svg";
import moodGreatIcon from "../../assets/icons/mood-great.svg";

const MOODS = [
  { id: "bad", label: "Bad", icon: moodBadIcon },
  { id: "low", label: "Low", icon: moodLowIcon },
  { id: "okay", label: "Okay", icon: moodOkayIcon },
  { id: "good", label: "Good", icon: moodGoodIcon },
  { id: "great", label: "Great", icon: moodGreatIcon },
];

export default function WellnessCheckIn({ onCheckedIn }) {
  const [checkedIn, setCheckedIn] = useState(null); // null = still loading
  const [submittingMood, setSubmittingMood] = useState(null);

  useEffect(() => {
    wellnessApi
      .getToday()
      .then((res) => {
        if (res.success) setCheckedIn(res.checkedIn);
      })
      .catch((err) => console.error("Failed to load today's check-in", err));
  }, []);

  const handleSelect = (mood) => {
    if (submittingMood) return;
    setSubmittingMood(mood);

    wellnessApi
      .checkin(mood)
      .then((res) => {
        if (res.success) {
          setCheckedIn(true);
          onCheckedIn?.(res.trend);
        }
      })
      .catch((err) => console.error("Failed to submit check-in", err))
      .finally(() => setSubmittingMood(null));
  };

  // Still loading, or already checked in today — the survey only shows once a day.
  if (checkedIn !== false) return null;

  return (
    <section className="wellness-checkin">
      <h2 className="wellness-checkin__title">How are you feeling today?</h2>
      <p className="wellness-checkin__subtitle">
        Your check-in helps us personalise your experience
      </p>

      <div className="wellness-checkin__row">
        {MOODS.map((mood) => (
          <button
            key={mood.id}
            type="button"
            className="wellness-checkin__mood"
            onClick={() => handleSelect(mood.id)}
            disabled={!!submittingMood}
          >
            <img src={mood.icon} alt="" />
            <span>{mood.label}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
