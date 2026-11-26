import { useState } from "react";
import { X } from "lucide-react";
import { feedbackApi } from "../../services/api";
import "./FeedbackModal.css";

const SENTIMENT_OPTIONS = [
  { id: "positive", emoji: "😊", label: "Loving it" },
  { id: "negative", emoji: "😕", label: "Not quite" },
];

/**
 * The monthly "how's your experience" prompt. Two entry points render this
 * same component: StoriesPage navigates Home with a nav flag 2s after the
 * Wrapped recap ends (see HomePage.jsx), and Profile > Feedback opens it
 * directly (see ProfilePage.jsx) — both check feedbackApi.getStatus() first
 * and skip/toast instead of rendering this if already submitted this month.
 */
export default function FeedbackModal({ onClose, onSubmitted }) {
  const [sentiment, setSentiment] = useState(null);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const handleSubmit = async () => {
    if (!sentiment || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await feedbackApi.submit({ sentiment, comment: comment.trim() });
      setDone(true);
      setTimeout(() => onSubmitted?.(), 1400);
    } catch (err) {
      setError(err.message || "Couldn't submit your feedback. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fbm-root">
      <div className="fbm-scrim" onClick={onClose} />

      <div className="fbm-sheet">
        <button type="button" className="fbm-close" onClick={onClose} aria-label="Close">
          <X size={16} />
        </button>

        {done ? (
          <div className="fbm-done">
            <span className="fbm-done-emoji">🎉</span>
            <p className="fbm-done-text">Thanks for sharing!</p>
          </div>
        ) : (
          <>
            <p className="fbm-title">How's your experience been?</p>
            <p className="fbm-subtitle">
              Your feedback helps us build a better LevelUp.
            </p>

            <div className="fbm-sentiments">
              {SENTIMENT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`fbm-sentiment ${sentiment === opt.id ? "is-selected" : ""}`}
                  onClick={() => setSentiment(opt.id)}
                  aria-pressed={sentiment === opt.id}
                >
                  <span className="fbm-sentiment-emoji">{opt.emoji}</span>
                  <span className="fbm-sentiment-label">{opt.label}</span>
                </button>
              ))}
            </div>

            <textarea
              className="fbm-textarea"
              placeholder="Anything you'd like us to know? (optional)"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={500}
              rows={3}
            />

            {error && <p className="fbm-error">{error}</p>}

            <button
              type="button"
              className={`fbm-submit ${submitting ? "loading" : ""}`}
              onClick={handleSubmit}
              disabled={!sentiment || submitting}
            >
              {submitting ? <span className="btn-spinner" /> : "Send feedback"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
