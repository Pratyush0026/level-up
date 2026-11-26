import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import ComingSoonBadge from "../components/ComingSoonBadge";
import "./LoanTrackingPage.css";

// ─────────────────────────────────────────────────────────
// Hackathon preview only — loan tracking isn't wired up to real
// disbursement/EMI data yet (today the loan flow only covers apply →
// details → instant approval, see LoanOffersPage/LoanDetailPage). This
// page shows what that experience will look like using static mock data,
// so every number below is illustrative, not read from any API.
// ─────────────────────────────────────────────────────────
const SUMMARY = {
  totalDisbursed: 898000,
  outstanding: 576900,
  activeLoans: 3,
  overdue: 1,
};

const UPCOMING_EMI = {
  amount: 8500,
  provider: "FlexPay",
  loanId: "LN-003",
  dueDate: "1st May, 2026",
};

const LOANS = [
  {
    id: "salary-advance",
    title: "Salary advance",
    provider: "FlexPay",
    loanId: "LN-003",
    status: "active",
    principal: 25000,
    installmentsPaid: 12,
    installmentsTotal: 15,
    emi: 8500,
  },
  {
    id: "personal-loan",
    title: "Personal loan",
    provider: "FlexPay",
    loanId: "LN-003",
    status: "closed",
    principal: 200000,
    installmentsPaid: 15,
    installmentsTotal: 15,
    emi: 13350,
  },
];

export default function LoanTrackingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tab, setTab] = useState("active");

  const visibleLoans = tab === "active" ? LOANS.filter((l) => l.status === "active") : LOANS;

  const goComingSoon = (title, description) =>
    navigate("/coming-soon", { state: { title, description } });

  return (
    <div className="ltp-root">
      <div className="ltp-header">
        <button type="button" className="ltp-back" onClick={() => navigate(-1)} aria-label="Go back">
          <ArrowLeft size={20} />
        </button>
        <h1 className="ltp-header-title">Track loans</h1>
        <ComingSoonBadge />
      </div>

      <div className="ltp-scroll">
        <div className="ltp-summary-grid">
          <div className="ltp-summary-stat">
            <span className="ltp-summary-label">Total disbursed</span>
            <span className="ltp-summary-value">₹{SUMMARY.totalDisbursed.toLocaleString("en-IN")}</span>
          </div>
          <div className="ltp-summary-stat">
            <span className="ltp-summary-label">Outstanding</span>
            <span className="ltp-summary-value">₹{SUMMARY.outstanding.toLocaleString("en-IN")}</span>
          </div>
          <div className="ltp-summary-stat">
            <span className="ltp-summary-label">Active loans</span>
            <span className="ltp-summary-value">{SUMMARY.activeLoans}</span>
          </div>
          <div className="ltp-summary-stat">
            <span className="ltp-summary-label">Overdue</span>
            <span className="ltp-summary-value ltp-summary-value--overdue">{SUMMARY.overdue}</span>
          </div>
        </div>

        <div className="ltp-emi-card">
          <div className="ltp-emi-info">
            <p className="ltp-emi-label">Upcoming EMI · ₹{UPCOMING_EMI.amount.toLocaleString("en-IN")}</p>
            <p className="ltp-emi-sub">{UPCOMING_EMI.provider} | {UPCOMING_EMI.loanId}</p>
            <p className="ltp-emi-due">Due on {UPCOMING_EMI.dueDate}</p>
          </div>
          <button
            type="button"
            className="ltp-pay-btn"
            onClick={() => goComingSoon("EMI Payments", "Paying an EMI directly from here is coming soon. For now, manage repayments from Wallet.")}
          >
            Pay now
          </button>
        </div>

        <div className="ltp-tabs">
          <button
            type="button"
            className={`ltp-tab ${tab === "active" ? "ltp-tab--active" : ""}`}
            onClick={() => setTab("active")}
          >
            Active
          </button>
          <button
            type="button"
            className={`ltp-tab ${tab === "all" ? "ltp-tab--active" : ""}`}
            onClick={() => setTab("all")}
          >
            All loans
          </button>
        </div>

        <div className="ltp-loan-list">
          {visibleLoans.map((loan) => {
            const pct = Math.round((loan.installmentsPaid / loan.installmentsTotal) * 100);
            const isClosed = loan.status === "closed";

            return (
              <div key={loan.id} className="ltp-loan-card">
                <div className="ltp-loan-top">
                  <div>
                    <p className="ltp-loan-title">{loan.title}</p>
                    <p className="ltp-loan-sub">{loan.provider} | {loan.loanId}</p>
                  </div>
                  <span className={`ltp-status ${isClosed ? "ltp-status--closed" : "ltp-status--active"}`}>
                    <span className="ltp-status-dot" />
                    {isClosed ? "Closed loan" : "Active"}
                  </span>
                </div>

                <p className="ltp-loan-amount">₹{loan.principal.toLocaleString("en-IN")}</p>

                <div className="ltp-progress-track">
                  <div
                    className={`ltp-progress-fill ${isClosed ? "ltp-progress-fill--closed" : ""}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="ltp-loan-bottom">
                  <span className="ltp-loan-paid">
                    {loan.installmentsPaid}/{loan.installmentsTotal} paid
                    {!isClosed && ` · EMI: ₹${loan.emi.toLocaleString("en-IN")}`}
                  </span>
                  <button
                    type="button"
                    className="ltp-details-btn"
                    onClick={() =>
                      isClosed
                        ? navigate("/loan-foreclosure-success", { state: { loan } })
                        : goComingSoon("Loan Details", "A full breakdown of this loan's schedule and history is coming soon.")
                    }
                  >
                    View details
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="ltp-snapshot-card">
          <p className="ltp-snapshot-title">Here's your financial snapshot</p>
          <p className="ltp-snapshot-emp">EMP ID: {user?.empId || "—"}</p>
          <button
            type="button"
            className="ltp-download-btn"
            onClick={() => goComingSoon("Statement Download", "Downloading a consolidated loan statement is coming soon.")}
          >
            Download statement
          </button>
        </div>
      </div>
    </div>
  );
}
