import { useState, useEffect } from "react";
import { coursesTakenApi, formsApi } from "../api/index";
import { useAuth } from "../context/AuthContext";
import { Spinner, Badge } from "../components/UI";
import { useNavigate } from "react-router-dom";

function StatCard({ label, value, accent, icon }) {
  return (
    <div style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${accent}22`, borderTop: `3px solid ${accent}`, borderRadius: 14, padding: "20px 22px", flex: 1, minWidth: 160 }}>
      <div style={{ fontSize: 36, fontWeight: 800, color: accent }}>{value}</div>
      <div style={{ color: "#94A3B8", fontSize: 13, marginTop: 4 }}>{icon} {label}</div>
    </div>
  );
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.user_id) return;
    Promise.all([
      coursesTakenApi.getByStudent(user.user_id),
      formsApi.getActive(user.user_id),
    ]).then(([c, f]) => {
      setCourses(c.data);
      setForms(f.data);
    }).finally(() => setLoading(false));
  }, [user]);

  const pendingForms = forms.filter(f => !f.Submitted);
  const completedForms = forms.filter(f => f.Submitted);

  if (loading) return <div style={{ background: "#030D0A", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}><Spinner /></div>;

  return (
    <div style={{ padding: "32px 36px", background: "#030D0A", minHeight: "100vh", fontFamily: "'DM Sans','Segoe UI',sans-serif" }}>
      {/* Greeting */}
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ color: "#F1F5F9", fontSize: 26, fontWeight: 700, margin: 0 }}>Welcome back, {user?.name?.split(" ")[0]} 👋</h1>
        <p style={{ color: "#374151", fontSize: 13, marginTop: 4 }}>{new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
      </div>

      {/* Stats */}
      <div style={{ display: "flex", gap: 16, marginBottom: 28, flexWrap: "wrap" }}>
        <StatCard label="Active Courses" value={courses.length} accent="#10B981" icon="📚" />
        <StatCard label="Pending Forms" value={pendingForms.length} accent="#F59E0B" icon="📋" />
        <StatCard label="Forms Completed" value={completedForms.length} accent="#3B82F6" icon="✅" />
      </div>

      {/* Pending forms */}
      {pendingForms.length > 0 && (
        <div style={{ marginBottom: 28 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <h2 style={{ color: "#E2E8F0", fontSize: 17, fontWeight: 700, margin: 0 }}>Pending Feedback Forms</h2>
            <button onClick={() => navigate("/student/forms")} style={{ background: "none", border: "none", color: "#10B981", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>View All →</button>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {pendingForms.slice(0, 3).map(f => (
              <div key={f.FormID} onClick={() => navigate("/student/forms")}
                style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 18px", background: "rgba(245,158,11,0.06)", border: "1px solid rgba(245,158,11,0.2)", borderRadius: 12, cursor: "pointer" }}>
                <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(245,158,11,0.15)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>📝</div>
                <div style={{ flex: 1 }}>
                  <div style={{ color: "#E2E8F0", fontWeight: 600, fontSize: 14 }}>{f.Title}</div>
                  <div style={{ color: "#64748B", fontSize: 12 }}>{f.CourseName} • {f.FacultyName}</div>
                </div>
                <Badge color="amber">{f.FeedbackPeriod}</Badge>
                <span style={{ color: "#94A3B8", fontSize: 12 }}>Due: {f.ActiveTo}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Current Courses */}
      <div>
        <h2 style={{ color: "#E2E8F0", fontSize: 17, fontWeight: 700, marginBottom: 14 }}>My Courses</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 12 }}>
          {courses.map(c => (
            <div key={c.CourseTakenID} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 12, padding: "16px 18px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: 8, background: "linear-gradient(135deg,#059669,#0D9488)", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontWeight: 700, fontSize: 13 }}>
                  {c.CourseName?.[0]}
                </div>
                <Badge color={c.CourseType === "Core" ? "blue" : "amber"}>{c.CourseType}</Badge>
              </div>
              <div style={{ color: "#E2E8F0", fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{c.CourseName}</div>
              <div style={{ color: "#64748B", fontSize: 12 }}>{c.FacultyName}</div>
              <div style={{ color: "#374151", fontSize: 11, marginTop: 6 }}>Sem {c.Semester} • Sec {c.Section} • {c.AcademicYear}</div>
            </div>
          ))}
          {courses.length === 0 && <div style={{ color: "#334155", fontSize: 14, padding: "24px 0" }}>No courses enrolled yet.</div>}
        </div>
      </div>
    </div>
  );
}
