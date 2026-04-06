import { useEffect, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from "recharts";
import { dashboardApi } from "../api/dashboard";
import { useAuth } from "../context/AuthContext";

// ── Colour palette ────────────────────────────────────────────────────────────
const BLUE   = "#3B82F6";
const INDIGO = "#6366F1";
const EMERALD= "#10B981";
const AMBER  = "#F59E0B";
const ROSE   = "#F43F5E";
const VIOLET = "#8B5CF6";
const CYAN   = "#06B6D4";
const ORANGE = "#F97316";

const SECTION_COLORS = [BLUE, EMERALD, AMBER, ROSE, VIOLET, CYAN, ORANGE, INDIGO];

// ── Helpers ───────────────────────────────────────────────────────────────────
function fmt(n) {
  if (n === null || n === undefined) return "—";
  return Number(n).toLocaleString();
}

function useAllData() {
  const [data, setData]     = useState({});
  const [loading, setLoad]  = useState(true);
  const [error, setError]   = useState(null);

  useEffect(() => {
    Promise.all([
      dashboardApi.getStats(),
      dashboardApi.getStudentsBySemester(),
      dashboardApi.getStudentsBySection(),
      dashboardApi.getCoursesByType(),
      dashboardApi.getFormsByPeriod(),
      dashboardApi.getFacultyByDepartment(),
      dashboardApi.getRecentStudents(),
      dashboardApi.getSemesterSectionMatrix(),
    ])
      .then(([stats, bySem, bySec, byCourse, byPeriod, byDept, recent, matrix]) => {
        setData({
          stats: stats.data,
          bySemester: bySem.data,
          bySection: bySec.data,
          byCourseType: byCourse.data,
          byPeriod: byPeriod.data,
          byDept: byDept.data,
          recentStudents: recent.data,
          matrix: matrix.data,
        });
      })
      .catch((e) => setError(e.message || "Failed to load data"))
      .finally(() => setLoad(false));
  }, []);

  return { data, loading, error };
}

// ── Stat Card ─────────────────────────────────────────────────────────────────
function StatCard({ label, value, icon, accent, sub }) {
  return (
    <div style={{ ...S.card, borderTop: `3px solid ${accent}` }}>
      <div style={S.cardTop}>
        <div style={{ ...S.iconBox, background: accent + "22", color: accent }}>
          {icon}
        </div>
        <span style={S.cardValue}>{fmt(value)}</span>
      </div>
      <div style={S.cardLabel}>{label}</div>
      {sub && <div style={S.cardSub}>{sub}</div>}
    </div>
  );
}

// ── Custom Tooltip ────────────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={S.tooltip}>
      <div style={S.tooltipLabel}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color || "#94A3B8", fontSize: 13 }}>
          {p.name}: <b>{fmt(p.value)}</b>
        </div>
      ))}
    </div>
  );
}

// ── Section label for pie chart ───────────────────────────────────────────────
function PieLabel({ cx, cy, midAngle, innerRadius, outerRadius, percent, name }) {
  const RADIAN = Math.PI / 180;
  const r = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + r * Math.cos(-midAngle * RADIAN);
  const y = cy + r * Math.sin(-midAngle * RADIAN);
  if (percent < 0.06) return null;
  return (
    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight={600}>
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
}

// ── Semester × Section Matrix ─────────────────────────────────────────────────
function SemesterMatrix({ matrix }) {
  if (!matrix?.length) return <Empty />;

  const semesters = [...new Set(matrix.map(r => r.semester))].sort((a, b) => a - b);
  const sections  = [...new Set(matrix.map(r => r.section))].sort();
  const lookup    = {};
  matrix.forEach(r => { lookup[`${r.semester}_${r.section}`] = r.count; });
  const maxVal    = Math.max(...matrix.map(r => r.count), 1);

  return (
    <div style={{ overflowX: "auto" }}>
      <table style={S.matrixTable}>
        <thead>
          <tr>
            <th style={S.matrixTh}>Sem \ Sec</th>
            {sections.map(sec => (
              <th key={sec} style={S.matrixTh}>{sec}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {semesters.map(sem => (
            <tr key={sem}>
              <td style={{ ...S.matrixTd, color: "#94A3B8", fontWeight: 600 }}>Sem {sem}</td>
              {sections.map(sec => {
                const val = lookup[`${sem}_${sec}`] || 0;
                const intensity = val / maxVal;
                return (
                  <td
                    key={sec}
                    style={{
                      ...S.matrixTd,
                      background: val
                        ? `rgba(59,130,246,${0.12 + intensity * 0.55})`
                        : "rgba(255,255,255,0.02)",
                      color: val ? "#E2E8F0" : "#334155",
                      fontWeight: val ? 600 : 400,
                    }}
                  >
                    {val || "—"}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Empty() {
  return <div style={S.empty}>No data available yet</div>;
}

function SectionTitle({ children, sub }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={S.sectionTitle}>{children}</div>
      {sub && <div style={S.sectionSub}>{sub}</div>}
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const { user } = useAuth();
  const { data, loading, error } = useAllData();
  const now = new Date();
  const timeStr = now.toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

  if (loading) return <LoadingScreen />;
  if (error)   return <ErrorScreen message={error} />;

  const { stats, bySemester, bySection, byCourseType, byPeriod, byDept, recentStudents, matrix } = data;

  return (
    <div style={S.page}>
      {/* ── Header ── */}
      <div style={S.header}>
        <div>
          <h1 style={S.pageTitle}>Admin Dashboard</h1>
          <p style={S.pageDate}>{timeStr}</p>
        </div>
        <div style={S.welcomeBadge}>
          <div style={S.welcomeAvatar}>{user?.name?.[0]?.toUpperCase() || "A"}</div>
          <div>
            <div style={S.welcomeName}>Welcome, {user?.name?.split(" ")[0] || "Admin"}</div>
            <div style={S.welcomeRole}>Administrator</div>
          </div>
        </div>
      </div>

      {/* ── KPI Cards ── */}
      <div style={S.kpiGrid}>
        <StatCard label="Total Students"     value={stats.total_students}    icon={<UsersIco />}   accent={BLUE}    sub="Currently enrolled" />
        <StatCard label="Faculty Members"    value={stats.total_faculty}     icon={<FacultyIco />} accent={EMERALD} sub="Teaching staff" />
        <StatCard label="Courses Offered"    value={stats.total_courses}     icon={<BookIco />}    accent={VIOLET}  sub="Core & Elective" />
        <StatCard label="Course Assignments" value={stats.course_assignments} icon={<LinkIco />}   accent={AMBER}   sub="Faculty-course links" />
        <StatCard label="Feedback Forms"     value={stats.total_forms}       icon={<FormIco />}    accent={CYAN}    sub="MID & END forms" />
        <StatCard label="Feedbacks Received" value={stats.feedback_submitted} icon={<StarIco />}   accent={ORANGE}  sub="Student responses" />
        <StatCard label="Courses Completed"  value={stats.courses_completed} icon={<CheckIco />}   accent={INDIGO}  sub="Across all batches" />
        <StatCard label="Passed Out"         value={stats.total_passed_out}  icon={<GradIco />}    accent={ROSE}    sub="Alumni" />
      </div>

      {/* ── Row 1: Bar Chart + Section Pie ── */}
      <div style={S.row2}>
        {/* Students by Semester */}
        <div style={{ ...S.panel, flex: 2 }}>
          <SectionTitle sub="Number of active students in each semester">
            Students by Semester
          </SectionTitle>
          {bySemester?.length ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={bySemester} barSize={32}>
                <XAxis dataKey="semester" tick={{ fill: "#64748B", fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#64748B", fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                <Bar dataKey="count" name="Students" radius={[6, 6, 0, 0]}>
                  {bySemester.map((_, i) => (
                    <Cell key={i} fill={SECTION_COLORS[i % SECTION_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <Empty />}
        </div>

        {/* Students by Section */}
        <div style={{ ...S.panel, flex: 1 }}>
          <SectionTitle sub="Distribution across sections">
            Students by Section
          </SectionTitle>
          {bySection?.length ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={bySection}
                  dataKey="count"
                  nameKey="section"
                  cx="50%"
                  cy="50%"
                  outerRadius={95}
                  labelLine={false}
                  label={<PieLabel />}
                >
                  {bySection.map((_, i) => (
                    <Cell key={i} fill={SECTION_COLORS[i % SECTION_COLORS.length]} />
                  ))}
                </Pie>
                <Legend
                  formatter={(v) => <span style={{ color: "#94A3B8", fontSize: 12 }}>{v}</span>}
                />
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          ) : <Empty />}
        </div>
      </div>

      {/* ── Row 2: Course Type Donut + Forms Period + Faculty by Dept ── */}
      <div style={S.row3}>
        {/* Course Type */}
        <div style={S.panel}>
          <SectionTitle sub="Core vs Elective split">Courses by Type</SectionTitle>
          {byCourseType?.length ? (
            <ResponsiveContainer width={210} height={210}>
              <PieChart>
                <Pie
                  data={byCourseType}
                  dataKey="count"
                  nameKey="type"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                  label={<PieLabel />}
                  labelLine={false}
                >
                  <Cell fill={BLUE} />
                  <Cell fill={EMERALD} />
                </Pie>
                <Legend formatter={(v) => <span style={{ color: "#94A3B8", fontSize: 12 }}>{v}</span>} />
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          ) : <Empty />}
        </div>

        {/* Feedback Period */}
        <div style={S.panel}>
          <SectionTitle sub="MID-term vs END-term forms">Forms by Period</SectionTitle>
          {byPeriod?.length ? (
            <ResponsiveContainer width={210} height={210}>
              <PieChart>
                <Pie
                  data={byPeriod}
                  dataKey="count"
                  nameKey="period"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                  label={<PieLabel />}
                  labelLine={false}
                >
                  <Cell fill={VIOLET} />
                  <Cell fill={AMBER} />
                </Pie>
                <Legend formatter={(v) => <span style={{ color: "#94A3B8", fontSize: 12 }}>{v}</span>} />
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          ) : <Empty />}
        </div>

        {/* Faculty by Department */}
        <div style={{ ...S.panel, flex: 2 }}>
          <SectionTitle sub="Faculty headcount per department">Faculty by Department</SectionTitle>
          {byDept?.length ? (
            <ResponsiveContainer width="80%" height={210}>
              <BarChart data={byDept} layout="vertical" barSize={18}>
                <XAxis type="number" tick={{ fill: "#64748B", fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="department" tick={{ fill: "#94A3B8", fontSize: 11 }} axisLine={false} tickLine={false} width={130} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                <Bar dataKey="count" name="Faculty" radius={[0, 6, 6, 0]}>
                  {byDept.map((_, i) => (
                    <Cell key={i} fill={SECTION_COLORS[i % SECTION_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <Empty />}
        </div>
      </div>
      {/* ── Row 3: Semester × Section Matrix + Recent Students ── */}
      <div style={S.row2}>
        {/* Matrix */}
        <div style={{ ...S.panel, flex: 1.4 }}>
          <SectionTitle sub="Student count per semester and section">
            Semester × Section Heatmap
          </SectionTitle>
          <SemesterMatrix matrix={matrix} />
        </div>

        {/* Recent Students */}
        <div style={{ ...S.panel, flex: 1 }}>
          <SectionTitle sub="Latest 5 student registrations">Recently Added Students</SectionTitle>
          {recentStudents?.length ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {recentStudents.map((s) => (
                <div key={s.reg_no} style={S.recentRow}>
                  <div style={S.recentAvatar}>
                    {s.name[0].toUpperCase()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={S.recentName}>{s.name}</div>
                    <div style={S.recentMeta}>{s.reg_no}</div>
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <div style={S.semBadge}>Sem {s.semester}</div>
                    <div style={S.recentMeta}>Sec {s.section}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : <Empty />}
        </div>
      </div>
    </div>
  );
}

// ── Loading & Error ───────────────────────────────────────────────────────────
function LoadingScreen() {
  return (
    <div style={{ ...S.page, display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
      <div style={{ textAlign: "center" }}>
        <div style={S.spinner} />
        <p style={{ color: "#64748B", marginTop: 16, fontSize: 14 }}>Loading dashboard data…</p>
      </div>
    </div>
  );
}

function ErrorScreen({ message }) {
  return (
    <div style={{ ...S.page, display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 48 }}>⚠️</div>
        <p style={{ color: "#F87171", marginTop: 12, fontSize: 15 }}>{message}</p>
        <p style={{ color: "#475569", fontSize: 13, marginTop: 4 }}>Check your backend connection and try refreshing.</p>
      </div>
    </div>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const S = {
  page: {
    padding: "32px 36px",
    background: "#0A0F1E",
    minHeight: "100vh",
    fontFamily: "'DM Sans','Segoe UI',sans-serif",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 32,
    flexWrap: "wrap",
    gap: 16,
  },
  pageTitle: { color: "#F1F5F9", fontSize: 26, fontWeight: 700, margin: 0, letterSpacing: "-0.5px" },
  pageDate:  { color: "#475569", fontSize: 13, marginTop: 4 },
  welcomeBadge: {
    display: "flex", alignItems: "center", gap: 10,
    background: "rgba(255,255,255,0.04)",
    border: "1px solid rgba(255,255,255,0.07)",
    borderRadius: 12, padding: "10px 16px",
  },
  welcomeAvatar: {
    width: 36, height: 36, borderRadius: "50%",
    background: "linear-gradient(135deg,#2563EB,#4F46E5)",
    color: "white", display: "flex", alignItems: "center",
    justifyContent: "center", fontWeight: 700, fontSize: 14,
  },
  welcomeName: { color: "#E2E8F0", fontSize: 14, fontWeight: 600 },
  welcomeRole: { color: "#475569", fontSize: 11 },

  // KPI grid
  kpiGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
    gap: 16,
    marginBottom: 24,
  },
  card: {
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.07)",
    borderRadius: 14,
    padding: "20px 20px 16px",
  },
  cardTop: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  iconBox: {
    width: 40, height: 40, borderRadius: 10,
    display: "flex", alignItems: "center", justifyContent: "center",
  },
  cardValue: { color: "#F1F5F9", fontSize: 28, fontWeight: 700 },
  cardLabel: { color: "#94A3B8", fontSize: 13, fontWeight: 600 },
  cardSub:   { color: "#475569", fontSize: 11, marginTop: 3 },

  // Panels / chart containers
  panel: {
    background: "rgba(240, 231, 231, 0.03)",
    border: "1px solid rgba(255,255,255,0.07)",
    borderRadius: 14,
    padding: "22px 24px",
  },
  row2: { display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" },
  row3: { display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" },

  sectionTitle: { color: "#E2E8F0", fontSize: 15, fontWeight: 600 },
  sectionSub:   { color: "#475569", fontSize: 12, marginTop: 3 },

  // Tooltip
  tooltip: {
    background: "#0F172A",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 8,
    padding: "8px 12px",
    fontSize: 13,
    color: "#E2E8F0",
  },
  tooltipLabel: { color: "#94A3B8", fontSize: 11, marginBottom: 4 },

  // Matrix
  matrixTable: { width: "100%", borderCollapse: "collapse", fontSize: 13 },
  matrixTh: {
    padding: "8px 12px", color: "#64748B", fontWeight: 600,
    textAlign: "center", borderBottom: "1px solid rgba(255,255,255,0.06)", fontSize: 12,
  },
  matrixTd: {
    padding: "7px 12px", textAlign: "center",
    borderBottom: "1px solid rgba(255,255,255,0.04)",
    borderRadius: 4, transition: "background 0.2s",
  },

  // Recent students
  recentRow: {
    display: "flex", alignItems: "center", gap: 12,
    padding: "10px 12px",
    background: "rgba(255,255,255,0.025)",
    borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.05)",
  },
  recentAvatar: {
    width: 34, height: 34, borderRadius: "50%",
    background: "linear-gradient(135deg,#1E40AF,#4338CA)",
    color: "white", display: "flex", alignItems: "center",
    justifyContent: "center", fontWeight: 700, fontSize: 13, flexShrink: 0,
  },
  recentName: { color: "#E2E8F0", fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  recentMeta: { color: "#475569", fontSize: 11, marginTop: 2 },
  semBadge: {
    display: "inline-block",
    background: "rgba(59,130,246,0.15)",
    color: "#60A5FA", borderRadius: 6,
    padding: "2px 8px", fontSize: 11, fontWeight: 600,
  },

  // Loading
  spinner: {
    width: 40, height: 40, margin: "0 auto",
    border: "3px solid rgba(255,255,255,0.08)",
    borderTopColor: BLUE,
    borderRadius: "50%",
    animation: "spin 0.8s linear infinite",
  },
  empty: { color: "#334155", fontSize: 14, padding: "40px 0", textAlign: "center" },
};

// ── Inline Icons ──────────────────────────────────────────────────────────────
const ico = (path, extra = "") => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">{
    typeof path === "string"
      ? <path d={path} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      : path
  }</svg>
);

function UsersIco()   { return ico("M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 17a5 5 0 00-10 0M7 17a5 5 0 00-5 2h16"); }
function FacultyIco() { return ico("M10 10a4 4 0 100-8 4 4 0 000 8zM3 18a7 7 0 0114 0"); }
function BookIco()    { return ico("M4 19.5A2.5 2.5 0 016.5 17H20M4 19.5A2.5 2.5 0 004 17V3h16v14H6.5M4 19.5V21"); }
function LinkIco()    { return ico("M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"); }
function FormIco()    { return ico("M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"); }
function StarIco()    { return ico("M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"); }
function CheckIco()   { return ico("M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"); }
function GradIco()    { return ico("M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"); }
