// Placeholder pages — will be replaced as we build each module

export function AdminDashboard() {
  return (
    <div style={pg}>
      <h1 style={h1}>Admin Dashboard</h1>
      <p style={sub}>Analytics overview coming in the next step.</p>
    </div>
  );
}

export function StudentDashboard() {
  return (
    <div style={pg}>
      <h1 style={h1}>Student Dashboard</h1>
      <p style={sub}>Your courses & forms overview coming soon.</p>
    </div>
  );
}

export function NotFound() {
  return (
    <div style={{ ...pg, textAlign: "center" }}>
      <h1 style={{ ...h1, fontSize: 64, margin: 0 }}>404</h1>
      <p style={sub}>Page not found.</p>
    </div>
  );
}

const pg = {
  padding: 40,
  fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
  minHeight: "100vh",
  background: "#0A0F1E",
};
const h1 = { color: "#E2E8F0", fontSize: 28, fontWeight: 700, marginBottom: 8 };
const sub = { color: "#64748B", fontSize: 15 };
