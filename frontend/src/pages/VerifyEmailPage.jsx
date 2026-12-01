import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { Layers, CheckCircle2, AlertCircle } from "lucide-react";
import { authApi } from "../api/client";

export default function VerifyEmailPage() {
  const { verificationToken } = useParams();
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("Verifying your email address...");

  useEffect(() => {
    if (!verificationToken) {
      setStatus("error");
      setMessage("Verification token is missing.");
      return;
    }

    authApi
      .verifyEmail(verificationToken)
      .then((res) => {
        setStatus("success");
        setMessage(res.message || "Your email has been verified!");
      })
      .catch((err) => {
        setStatus("error");
        setMessage(err.message || "Verification link is invalid or expired.");
      });
  }, [verificationToken]);

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ textAlign: "center" }}>
        <div className="auth-brand" style={{ justifyContent: "center" }}>
          <div className="brand-mark">
            <Layers size={19} />
          </div>
          <span className="brand-name">ProjectFlow</span>
        </div>

        {status === "loading" && (
          <div style={{ padding: "24px 0" }}>
            <div className="spinner" style={{ margin: "0 auto 14px" }} />
            <p style={{ color: "var(--text-secondary)" }}>{message}</p>
          </div>
        )}

        {status === "success" && (
          <div style={{ padding: "12px 0" }}>
            <CheckCircle2
              size={44}
              color="var(--success)"
              style={{ marginBottom: 12 }}
            />
            <h1 className="auth-title">Email Verified</h1>
            <p className="auth-subtitle">{message}</p>
            <Link to="/" className="btn btn-primary btn-block">
              Continue to Workspace
            </Link>
          </div>
        )}

        {status === "error" && (
          <div style={{ padding: "12px 0" }}>
            <AlertCircle
              size={44}
              color="var(--danger)"
              style={{ marginBottom: 12 }}
            />
            <h1 className="auth-title">Verification Failed</h1>
            <p className="auth-subtitle">{message}</p>
            <Link to="/login" className="btn btn-secondary btn-block">
              Go to Sign In
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
