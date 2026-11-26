import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { healthBenefitsApi } from "../../services/api";
import "./HealthBenefitFormModal.css";

// Renders whatever fields the selected benefit declares (see
// healthBenefits.controller.js's HEALTH_BENEFITS catalog) instead of one
// hardcoded form per benefit type — reuses the app's existing modal/form
// classes (wallet-modal-*, form-*, btn-primary) so it looks consistent
// with the rest of the app for free.
export default function HealthBenefitFormModal({ benefit, onClose }) {
  const [formData, setFormData] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState(null);

  if (!benefit) return null;

  const handleChange = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const missing = benefit.fields.find(
      (field) => field.required && !String(formData[field.name] || "").trim(),
    );
    if (missing) {
      setError(`${missing.label} is required`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await healthBenefitsApi.submitRequest(benefit.id, formData);
      if (res.success) {
        setSuccessMessage(res.message);
      } else {
        setError(res.message || "Something went wrong");
      }
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="wallet-modal-overlay" onClick={() => !submitting && onClose()}>
      <div className="wallet-modal-card" onClick={(e) => e.stopPropagation()}>
        {successMessage ? (
          <div className="hbf-success">
            <CheckCircle2 size={44} strokeWidth={1.5} color="#3DA16C" />
            <p className="hbf-success-message">{successMessage}</p>
            <button type="button" className="btn-primary w-full" onClick={onClose}>
              Done
            </button>
          </div>
        ) : (
          <>
            <div className="modal-header">
              <h3>{benefit.formTitle}</h3>
              <button className="modal-close" onClick={onClose} disabled={submitting}>
                &times;
              </button>
            </div>

            <p className="hbf-intro">{benefit.formIntro}</p>

            {error && <div className="modal-error-alert">{error}</div>}

            <form onSubmit={handleSubmit} className="modal-form">
              {benefit.fields.map((field) => (
                <div className="form-group" key={field.name}>
                  <label className="form-label" htmlFor={field.name}>
                    {field.label}
                  </label>

                  {field.type === "select" ? (
                    <select
                      id={field.name}
                      className="form-input form-select"
                      value={formData[field.name] || ""}
                      onChange={(e) => handleChange(field.name, e.target.value)}
                      disabled={submitting}
                    >
                      <option value="">Select {field.label.toLowerCase()}</option>
                      {field.options.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  ) : field.type === "textarea" ? (
                    <textarea
                      id={field.name}
                      className="form-input hbf-textarea"
                      value={formData[field.name] || ""}
                      onChange={(e) => handleChange(field.name, e.target.value)}
                      disabled={submitting}
                    />
                  ) : (
                    <input
                      id={field.name}
                      type={field.type}
                      className="form-input"
                      value={formData[field.name] || ""}
                      onChange={(e) => handleChange(field.name, e.target.value)}
                      disabled={submitting}
                    />
                  )}
                </div>
              ))}

              <button type="submit" className="btn-primary w-full" disabled={submitting}>
                {submitting ? <span className="btn-spinner" /> : benefit.submitLabel}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
