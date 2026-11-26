import { useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Download } from "lucide-react";
import "./LoanForeclosureSuccessPage.css";

// Hackathon preview only — reached from LoanTrackingPage's mock "closed"
// loan. There's no real foreclosure flow yet (no payment, no certificate
// email); this is a static preview of what that confirmation will look
// like once loan tracking is actually built.
const STEPS = ["Review", "Processing", "Success"];

const DEFAULT_LOAN = {
  title: "Salary advance",
  provider: "FlexPay",
  loanId: "LN-003",
  emi: 8500,
};

export default function LoanForeclosureSuccessPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const loan = location.state?.loan || DEFAULT_LOAN;

  return (
    <div className="lfs-root">
      <div className="lfs-header">
        <button type="button" className="lfs-back" onClick={() => navigate(-1)} aria-label="Go back">
          <ArrowLeft size={20} />
        </button>
        <h1 className="lfs-header-title">Success</h1>
      </div>

      <div className="lfs-scroll">
        <p className="lfs-loan-title">{loan.title}</p>
        <p className="lfs-loan-sub">{loan.provider} | {loan.loanId}</p>

        <div className="lfs-steps">
          {STEPS.map((step, i) => (
            <div className="lfs-step" key={step}>
              <div className="lfs-step-row">
                <span className="lfs-step-dot" />
                {i < STEPS.length - 1 && <span className="lfs-step-line" />}
              </div>
              <span className="lfs-step-label">{step}</span>
            </div>
          ))}
        </div>

        <div className="lfs-card">
          <div className="lfs-check-circle">
            <CheckCircle2 size={40} strokeWidth={1.5} />
          </div>
          <p className="lfs-success-title">Loan closed successfully!</p>
          <p className="lfs-success-sub">Your {loan.title.toLowerCase()} with {loan.provider} has been closed.</p>

          <div className="lfs-detail-row">
            <span className="lfs-detail-label">Transaction ID</span>
            <span className="lfs-detail-value">FC6677512147</span>
          </div>
          <div className="lfs-detail-row">
            <span className="lfs-detail-label">Amount paid</span>
            <span className="lfs-detail-value">₹{loan.emi.toLocaleString("en-IN")}</span>
          </div>
          <div className="lfs-detail-row">
            <span className="lfs-detail-label">Payment mode</span>
            <span className="lfs-detail-value">UPI</span>
          </div>
          <div className="lfs-detail-row">
            <span className="lfs-detail-label">Status</span>
            <span className="lfs-status-pill">Foreclosed</span>
          </div>

          <p className="lfs-cert-note">
            A closure certificate will be sent to your registered email within 7 working days.
          </p>
        </div>

        <div className="lfs-footer">
          <p className="lfs-foreclosed-on">Foreclosed on : 1st Feb, 2026</p>
          <button
            type="button"
            className="lfs-download-btn"
            onClick={() =>
              navigate("/coming-soon", {
                state: { title: "Receipt Download", description: "Downloading a closure receipt is coming soon." },
              })
            }
          >
            <Download size={16} />
            Download receipt
          </button>
        </div>
      </div>
    </div>
  );
}
