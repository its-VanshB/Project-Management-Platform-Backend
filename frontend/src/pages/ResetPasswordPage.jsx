import { useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { Layers, KeyRound } from "lucide-react";
import { authApi } from "../api/client";
import { useToast } from "../context/ToastContext";

export default function ResetPasswordPage() {
  const { resetToken } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      await authApi.resetPassword(resetToken, { newPassword });
      showToast("Password reset successfully! Please sign in.", "success");
      navigate("/login");
    } catch (err) {
      setError(err.message || "Reset token is invalid or expired");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="brand-mark">
            <Layers size={19} />
          </div>
          <span className="brand-name">ProjectFlow</span>
        </div>

        <h1 className="auth-title">Set a new password</h1>
        <p className="auth-subtitle">
          Choose a strong password of at least 6 characters.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="rp-new">
              New Password
            </label>
            <input
              id="rp-new"
              type="password"
              className="input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={6}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="rp-confirm">
              Confirm Password
            </label>
            <input
              id="rp-confirm"
              type="password"
              className="input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={6}
              required
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={submitting}
          >
            <KeyRound size={16} />
            {submitting ? "Updating..." : "Update Password"}
          </button>
        </form>

        <div className="auth-footer">
          <Link to="/login" className="auth-link">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
