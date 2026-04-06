import { useState } from "react";
import { authApi } from "../api/client";
import { Btn, Field, Toast } from "../components/UI";

export default function ChangePasswordPage() {
  const [form, setForm] = useState({ current_password: "", new_password: "", confirm: "" });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const showToast = (m, t = "success") => { setToast({ message: m, type: t }); setTimeout(() => setToast(null), 4000); };

  async function handleSubmit(e) {
    e.preventDefault();
    if (form.new_password !== form.confirm) { showToast("New passwords don't match", "error"); return; }
    if (form.new_password.length < 6) { showToast("Password must be at least 6 characters", "error"); return; }
    setLoading(true);
    try {
      await authApi.changePassword(form.current_password, form.new_password);
      showToast("Password changed successfully!");
      setForm({ current_password: "", new_password: "", confirm: "" });
    } catch (e) { showToast(e.response?.data?.detail || "Failed to change password", "error"); }
    finally { setLoading(false); }
  }

  const inputStyle = { width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, padding: "10px 12px", color: "#E2E8F0", fontSize: 14, outline: "none", boxSizing: "border-box", fontFamily: "inherit" };

  return (
    <div style={{ padding: "32px 36px", background: "#030D0A", minHeight: "100vh", fontFamily: "'DM Sans','Segoe UI',sans-serif" }}>
      <h1 style={{ color: "#F1F5F9", fontSize: 22, fontWeight: 700, marginBottom: 6 }}>Change Password</h1>
      <p style={{ color: "#374151", fontSize: 13, marginBottom: 32 }}>Update your account password below</p>
      <div style={{ maxWidth: 420 }}>
        <form onSubmit={handleSubmit}>
          <Field label="Current Password">
            <input required type="password" value={form.current_password} onChange={e => set("current_password", e.target.value)} style={inputStyle} placeholder="Enter current password" />
          </Field>
          <Field label="New Password">
            <input required type="password" value={form.new_password} onChange={e => set("new_password", e.target.value)} style={inputStyle} placeholder="At least 6 characters" />
          </Field>
          <Field label="Confirm New Password">
            <input required type="password" value={form.confirm} onChange={e => set("confirm", e.target.value)} style={inputStyle} placeholder="Repeat new password" />
          </Field>
          <div style={{ marginTop: 24 }}>
            <Btn type="submit" disabled={loading}>{loading ? "Saving…" : "Change Password"}</Btn>
          </div>
        </form>
      </div>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
