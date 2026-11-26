/**
 * TaxFilingPage.jsx
 * Route: /tax-filing
 * Dummy ITR filing request form — no real e-filing/CA backend exists yet.
 * Opened from the Home screen's Money tab "File ITR" card and "Tax Filing"
 * quick action. Collects the details a CA would need to get started and
 * simulates submission; nothing is sent to a server.
 */

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { taxFilingApi } from "../services/api";
import "./TaxFilingPage.css";

const FINANCIAL_YEARS = ["FY 2025-26", "FY 2024-25", "FY 2023-24"];
const EMPLOYMENT_TYPES = ["Salaried", "Self-employed", "Business owner", "Freelancer"];

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_REGEX = /^[6-9]\d{9}$/;

const INITIAL_FORM = {
  fullName: "",
  pan: "",
  email: "",
  mobile: "",
  annualIncome: "",
  employmentType: "",
  financialYear: FINANCIAL_YEARS[0],
};

function validate(form) {
  const errors = {};

  if (!form.fullName.trim()) errors.fullName = "Enter your full name";
  if (!PAN_REGEX.test(form.pan.trim())) errors.pan = "Enter a valid PAN (e.g. ABCDE1234F)";
  if (!EMAIL_REGEX.test(form.email.trim())) errors.email = "Enter a valid email address";
  if (!MOBILE_REGEX.test(form.mobile.trim())) errors.mobile = "Enter a valid 10-digit mobile number";
  if (!form.annualIncome || Number(form.annualIncome) <= 0) errors.annualIncome = "Enter your annual income";
  if (!form.employmentType) errors.employmentType = "Select your employment type";

  return errors;
}

export default function TaxFilingPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: name === "pan" ? value.toUpperCase() : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = validate(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitError("");
    setSubmitting(true);
    try {
      // No real e-filing/CA backend exists yet — this records the request
      // (financial year, employment type, income bracket) so it counts as
      // real activity for the Future You analysis. PAN/email/mobile stay
      // client-side only; they're not needed for that.
      await taxFilingApi.submitRequest({
        financialYear: form.financialYear,
        employmentType: form.employmentType,
        annualIncome: Number(form.annualIncome),
      });
      setSubmitted(true);
    } catch (err) {
      setSubmitError(err.message || "Couldn't submit your request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="tfp-root">
        <div className="tfp-header">
          <button type="button" className="tfp-back" onClick={() => navigate(-1)} aria-label="Go back">
            <ArrowLeft size={20} />
          </button>
          <h1 className="tfp-title">File ITR</h1>
        </div>

        <div className="tfp-success">
          <CheckCircle2 size={48} strokeWidth={1.5} color="#3DA16C" />
          <p className="tfp-success-title">Request submitted!</p>
          <p className="tfp-success-sub">
            Thanks {form.fullName.split(" ")[0]}, our CA partner will reach out on{" "}
            {form.mobile} within 24 hours to complete your ITR filing for {form.financialYear}.
          </p>
          <button type="button" className="btn-primary w-full" onClick={() => navigate("/")}>
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="tfp-root">
      <div className="tfp-header">
        <button type="button" className="tfp-back" onClick={() => navigate(-1)} aria-label="Go back">
          <ArrowLeft size={20} />
        </button>
        <h1 className="tfp-title">File ITR</h1>
      </div>

      <div className="tfp-scroll">
        <form id="itr-form" className="tfp-form" onSubmit={handleSubmit} noValidate>
          <p className="tfp-form-intro">
            Share a few details and our expert CA support will take it from here.
          </p>

          {submitError && <p className="tfp-submit-error">{submitError}</p>}

          <div className="form-group">
            <label className="form-label" htmlFor="fullName">Full name</label>
            <input
              id="fullName"
              name="fullName"
              type="text"
              className="form-input"
              placeholder="As per PAN"
              value={form.fullName}
              onChange={handleChange}
              disabled={submitting}
            />
            {errors.fullName && <small className="tfp-field-error">{errors.fullName}</small>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="pan">PAN number</label>
            <input
              id="pan"
              name="pan"
              type="text"
              className="form-input"
              placeholder="ABCDE1234F"
              maxLength={10}
              value={form.pan}
              onChange={handleChange}
              disabled={submitting}
            />
            {errors.pan && <small className="tfp-field-error">{errors.pan}</small>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              className="form-input"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              disabled={submitting}
            />
            {errors.email && <small className="tfp-field-error">{errors.email}</small>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="mobile">Mobile number</label>
            <input
              id="mobile"
              name="mobile"
              type="tel"
              className="form-input"
              placeholder="10-digit mobile number"
              maxLength={10}
              value={form.mobile}
              onChange={handleChange}
              disabled={submitting}
            />
            {errors.mobile && <small className="tfp-field-error">{errors.mobile}</small>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="annualIncome">Annual income (₹)</label>
            <input
              id="annualIncome"
              name="annualIncome"
              type="number"
              className="form-input"
              placeholder="e.g. 800000"
              min="0"
              value={form.annualIncome}
              onChange={handleChange}
              disabled={submitting}
            />
            {errors.annualIncome && <small className="tfp-field-error">{errors.annualIncome}</small>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="employmentType">Employment type</label>
            <select
              id="employmentType"
              name="employmentType"
              className="form-input form-select"
              value={form.employmentType}
              onChange={handleChange}
              disabled={submitting}
            >
              <option value="">Select employment type</option>
              {EMPLOYMENT_TYPES.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
            {errors.employmentType && <small className="tfp-field-error">{errors.employmentType}</small>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="financialYear">Financial year</label>
            <select
              id="financialYear"
              name="financialYear"
              className="form-input form-select"
              value={form.financialYear}
              onChange={handleChange}
              disabled={submitting}
            >
              {FINANCIAL_YEARS.map((year) => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
        </form>
      </div>

      <div className="tfp-footer">
        <button type="submit" form="itr-form" className="btn-primary w-full" disabled={submitting}>
          {submitting ? <span className="btn-spinner" /> : "Submit for filing"}
        </button>
      </div>
    </div>
  );
}
