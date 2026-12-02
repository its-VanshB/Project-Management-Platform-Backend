import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Layers, LogIn, Sparkles } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function LoginPage() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setError("Please enter your email/username and password.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const isEmail = identifier.includes("@");
      const payload = isEmail
        ? { email: identifier.trim(), password }
        : { username: identifier.trim().toLowerCase(), password };
      await login(payload);
      showToast("Signed in successfully", "success");
      navigate("/");
    } catch (err) {
      setError(err.message || "Invalid credentials");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setIdentifier("demo@projectflow.dev");
    setPassword("Demo@123");
    setSubmitting(true);
    setError("");
    try {
      await login({ email: "demo@projectflow.dev", password: "Demo@123" });
      showToast("Signed in as Alex Rivera (Demo Account)", "success");
      navigate("/");
    } catch (err) {
      setError(err.message || "Demo login failed");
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

        <h1 className="auth-title">Sign in to your account</h1>
        <p className="auth-subtitle">
          Manage your projects, tasks, and team collaboration in one place.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="login-identifier">
              Email or Username
            </label>
            <input
              id="login-identifier"
              className="input"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="you@company.com or username"
              autoComplete="username"
              autoFocus
              required
            />
          </div>

          <div className="form-group">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <label className="form-label" htmlFor="login-password">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="auth-link"
                style={{ fontSize: 12.5 }}
              >
                Forgot password?
              </Link>
            </div>
            <input
              id="login-password"
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={submitting}
            style={{ marginTop: 8 }}
          >
            <LogIn size={16} />
            {submitting ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div
          style={{
            marginTop: 16,
            paddingTop: 16,
            borderTop: "1px solid var(--border)",
          }}
        >
          <button
            type="button"
            className="btn btn-secondary btn-block"
            onClick={handleDemoLogin}
            disabled={submitting}
          >
            <Sparkles size={15} color="var(--primary)" />
            Sign in with Demo Account
          </button>
          <p
            style={{
              margin: "8px 0 0",
              textAlign: "center",
              fontSize: 11.5,
              color: "var(--text-muted)",
            }}
          >
            Demo credentials: <code>demo@projectflow.dev</code> /{" "}
            <code>Demo@123</code>
          </p>
        </div>

        <div className="auth-footer">
          Don&apos;t have an account?{" "}
          <Link to="/register" className="auth-link">
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}
