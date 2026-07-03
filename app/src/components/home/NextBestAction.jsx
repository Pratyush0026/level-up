import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { tasksApi } from "../../services/api";
import "./NextBestAction.css";

// ── Icon imports — drop your Figma SVGs into src/assets/icons/ ──
import sectionArrowIcon from "../../assets/icons/next-action-arrow.svg";
import clockIcon from "../../assets/icons/clock-icon.svg";
import taskIllustration from "../../assets/icons/task-illustration.svg";
import completeArrowIcon from "../../assets/icons/arrow-right.svg";

function daysToGoLabel(task) {
  if (!task.dueDate) return task.dueDateLabel || "Soon";

  const dueDay = new Date(task.dueDate).setHours(0, 0, 0, 0);
  const today = new Date().setHours(0, 0, 0, 0);
  const days = Math.round((dueDay - today) / 86400000);

  if (days < 0) return "Overdue";
  if (days === 0) return "Due today";
  return `${days}d to go`;
}

export default function NextBestAction() {
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    tasksApi
      .getAll("pending")
      .then((res) => {
        if (!res.success) return;
        const pending = res.pending || {};
        const allPending = [
          ...(pending.today || []),
          ...(pending.week || []),
          ...(pending.later || []),
        ];
        allPending.sort((a, b) => (b.priority || 0) - (a.priority || 0));
        setTask(allPending[0] || null);
      })
      .catch((err) => console.error("Failed to load tasks", err))
      .finally(() => setLoaded(true));
  }, []);

  if (!loaded) return null;

  return (
    <section className="nba">
      <div className="nba__heading">
        <img src={sectionArrowIcon} alt="" />
        <h2>Next best action</h2>
      </div>

      {task ? (
        <div className="nba__card">
          <div className="nba__image">
            <img src={taskIllustration} alt="" />
          </div>

          <div className="nba__body">
            <p className="nba__title">{task.title}</p>
            <p className="nba__subtitle">
              Unlock{" "}
              {task.rewardType === "money"
                ? `₹${task.rewardAmount}`
                : `+${task.rewardAmount} pts`}{" "}
              benefit
            </p>

            <div className="nba__bottom-row">
              <div className="nba__time">
                <p className="nba__time-label">Time left</p>
                <div className="nba__time-row">
                  <img src={clockIcon} alt="" />
                  <span className="nba__time-value">
                    {daysToGoLabel(task)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                className="nba__cta"
                onClick={() => navigate("/complete-task", { state: { task } })}
              >
                Complete
                <img src={completeArrowIcon} alt="" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="nba__empty">
          <p className="nba__empty-title">All caught up!</p>
          <p className="nba__empty-sub">
            You've completed all pending tasks for now.
          </p>
        </div>
      )}
    </section>
  );
}
