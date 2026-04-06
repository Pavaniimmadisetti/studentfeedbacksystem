import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    e.stopPropagation();
    if (!userId.trim() || !password.trim()) {
      setError("Please enter both User ID and Password.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const userType = await login(userId.trim(), password);
      navigate(userType === "Admin" ? "/admin" : "/student", { replace: true });
    } catch (err) {
      setError(err.response?.data?.detail || "Invalid credentials. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={styles.root}>
      {/* Background grid */}
      <div style={styles.grid} />

      {/* Accent blobs */}
      <div style={{ ...styles.blob, top: "10%", left: "5%", background: "rgba(59,130,246,0.15)", width: 400, height: 400 }} />
      <div style={{ ...styles.blob, bottom: "10%", right: "5%", background: "rgba(99,102,241,0.12)", width: 500, height: 500 }} />

      <div style={styles.card}>
        {/* Header */}
        <div style={styles.cardHeader}>
          <div style={styles.logoWrap}>
            <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
              <rect width="36" height="36" rx="10" fill="#2563EB" />
              <path d="M18 8L28 13V23L18 28L8 23V13L18 8Z" fill="white" fillOpacity="0.9" />
              <path d="M18 14L23 17V23L18 26L13 23V17L18 14Z" fill="#2563EB" />
            </svg>
          </div>
          <h1 style={styles.collegeName}>BEC College</h1>
          <p style={styles.tagline}>Management System</p>
        </div>

        {/* Divider */}
        <div style={styles.divider} />

        <h2 style={styles.signInTitle}>Sign in to your account</h2>
        <p style={styles.signInSub}>Enter your credentials to continue</p>

        <form onSubmit={handleSubmit} style={styles.form} noValidate>
          {/* Error */}
          {error && (
            <div style={styles.errorBox}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
                <circle cx="8" cy="8" r="7" stroke="#F87171" strokeWidth="1.5" />
                <path d="M8 5v3M8 11v.5" stroke="#F87171" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              {error}
            </div>
          )}

          {/* User ID */}
          <div style={styles.fieldGroup}>
            <label style={styles.label}>User ID</label>
            <div style={styles.inputWrap}>
              <svg style={styles.inputIcon} width="16" height="16" viewBox="0 0 16 16" fill="none">
                <circle cx="8" cy="5" r="3" stroke="#64748B" strokeWidth="1.5" />
                <path d="M2 13c0-3.314 2.686-6 6-6s6 2.686 6 6" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <input
                style={styles.input}
                type="text"
                placeholder="Enter your User ID"
                value={userId}
                onChange={(e) => { setUserId(e.target.value); setError(""); }}
                autoComplete="username"
                autoFocus
              />
            </div>
          </div>

          {/* Password */}
          <div style={styles.fieldGroup}>
            <label style={styles.label}>Password</label>
            <div style={styles.inputWrap}>
              <svg style={styles.inputIcon} width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="2" y="7" width="12" height="8" rx="2" stroke="#64748B" strokeWidth="1.5" />
                <path d="M5 7V5a3 3 0 016 0v2" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <input
                style={{ ...styles.input, paddingRight: 44 }}
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(""); }}
                autoComplete="current-password"
              />
              <button
                type="button"
                style={styles.eyeBtn}
                onClick={() => setShowPassword((v) => !v)}
                tabIndex={-1}
              >
                {showPassword ? (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5z" stroke="#64748B" strokeWidth="1.5" />
                    <circle cx="8" cy="8" r="2" stroke="#64748B" strokeWidth="1.5" />
                    <line x1="2" y1="2" x2="14" y2="14" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5z" stroke="#64748B" strokeWidth="1.5" />
                    <circle cx="8" cy="8" r="2" stroke="#64748B" strokeWidth="1.5" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          <button type="submit" style={styles.submitBtn} disabled={loading}>
            {loading ? (
              <span style={styles.spinnerWrap}>
                <span style={styles.spinner} />
                Signing in...
              </span>
            ) : (
              "Sign In"
            )}
          </button>
        </form>

        <p style={styles.hint}>
          Default password for new accounts: <code style={styles.code}>Bec@1234</code>
        </p>
      </div>

      <p style={styles.footer}>© {new Date().getFullYear()} BEC College. All rights reserved.</p>
    </div>
  );
}

const styles = {
  root: {
    minHeight: "100vh",
    background: "#020817",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: "24px",
    fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
    position: "relative",
    overflow: "hidden",
  },
  grid: {
    position: "absolute",
    inset: 0,
    backgroundImage:
      "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
    backgroundSize: "40px 40px",
    pointerEvents: "none",
  },
  blob: {
    position: "absolute",
    borderRadius: "50%",
    filter: "blur(80px)",
    pointerEvents: "none",
  },
  card: {
    position: "relative",
    zIndex: 10,
    width: "100%",
    maxWidth: 440,
    background: "rgba(15, 23, 42, 0.85)",
    backdropFilter: "blur(20px)",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 20,
    padding: "40px 36px",
    boxShadow: "0 25px 60px rgba(0,0,0,0.5)",
  },
  cardHeader: {
    textAlign: "center",
    marginBottom: 24,
  },
  logoWrap: {
    display: "inline-flex",
    marginBottom: 14,
  },
  collegeName: {
    color: "#F1F5F9",
    fontSize: 24,
    fontWeight: 700,
    margin: 0,
    letterSpacing: "-0.5px",
  },
  tagline: {
    color: "#64748B",
    fontSize: 13,
    margin: "4px 0 0",
  },
  divider: {
    height: 1,
    background: "rgba(255,255,255,0.06)",
    marginBottom: 24,
  },
  signInTitle: {
    color: "#E2E8F0",
    fontSize: 18,
    fontWeight: 600,
    margin: "0 0 4px",
  },
  signInSub: {
    color: "#475569",
    fontSize: 13,
    margin: "0 0 24px",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: 16,
  },
  errorBox: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    background: "rgba(239,68,68,0.08)",
    border: "1px solid rgba(239,68,68,0.2)",
    borderRadius: 10,
    padding: "10px 14px",
    color: "#FCA5A5",
    fontSize: 13,
  },
  fieldGroup: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
  },
  label: {
    color: "#94A3B8",
    fontSize: 13,
    fontWeight: 500,
  },
  inputWrap: {
    position: "relative",
  },
  inputIcon: {
    position: "absolute",
    left: 14,
    top: "50%",
    transform: "translateY(-50%)",
    pointerEvents: "none",
  },
  input: {
    width: "100%",
    background: "rgba(255,255,255,0.04)",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 10,
    padding: "11px 14px 11px 40px",
    color: "#E2E8F0",
    fontSize: 14,
    outline: "none",
    boxSizing: "border-box",
    transition: "border-color 0.2s",
  },
  eyeBtn: {
    position: "absolute",
    right: 12,
    top: "50%",
    transform: "translateY(-50%)",
    background: "none",
    border: "none",
    cursor: "pointer",
    padding: 4,
    display: "flex",
    alignItems: "center",
  },
  submitBtn: {
    marginTop: 8,
    width: "100%",
    background: "linear-gradient(135deg, #2563EB, #4F46E5)",
    color: "white",
    border: "none",
    borderRadius: 10,
    padding: "13px",
    fontSize: 15,
    fontWeight: 600,
    cursor: "pointer",
    transition: "opacity 0.2s",
    boxShadow: "0 4px 20px rgba(37,99,235,0.35)",
  },
  spinnerWrap: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  spinner: {
    display: "inline-block",
    width: 16,
    height: 16,
    border: "2px solid rgba(255,255,255,0.3)",
    borderTopColor: "white",
    borderRadius: "50%",
    animation: "spin 0.7s linear infinite",
  },
  hint: {
    marginTop: 20,
    textAlign: "center",
    color: "#475569",
    fontSize: 12,
  },
  code: {
    background: "rgba(255,255,255,0.07)",
    borderRadius: 4,
    padding: "1px 6px",
    color: "#94A3B8",
    fontFamily: "monospace",
    fontSize: 12,
  },
  footer: {
    position: "relative",
    zIndex: 10,
    marginTop: 24,
    color: "#334155",
    fontSize: 12,
  },
};
