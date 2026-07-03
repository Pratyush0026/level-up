import { useNavigate } from "react-router-dom";
import "./MonthWrapped.css";

import wrappedBg from "../../assets/icons/wrapped-bg.svg";
import loopIcon from "../../assets/loop-icon.svg";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function getPrevMonthName() {
  const d = new Date();
  d.setMonth(d.getMonth() - 1);
  return MONTHS[d.getMonth()];
}

export default function MonthWrapped() {
  const navigate = useNavigate();
  const prevMonth = getPrevMonthName();

  return (
    <div
      className="month-wrapped"
      style={{ backgroundImage: `url(${wrappedBg})` }}
      onClick={() => navigate("/stories")}
    >
      <img
        className="month-wrapped__icon"
        src={loopIcon}
        alt=""
        aria-hidden="true"
      />

      <div className="month-wrapped__row">
        <div className="month-wrapped__body">
          <p className="month-wrapped__title">{prevMonth} Wrapped Up</p>
          <p className="month-wrapped__sub">See your monthly report</p>
        </div>

        <button
          type="button"
          className="month-wrapped__cta"
          onClick={(e) => {
            e.stopPropagation();
            navigate("/stories");
          }}
        >
          Check out
        </button>
      </div>
    </div>
  );
}
