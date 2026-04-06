import { useState, useEffect } from "react";
import { formsApi, feedbackApi, facultyApi } from "../api/index";
import { PageShell, Select, Spinner, Panel, Badge, Btn, Modal, Field, Input } from "../components/UI";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";
import * as XLSX from "https://cdn.sheetjs.com/xlsx-0.20.1/package/xlsx.mjs";

// ── Question definitions ──────────────────────────────────────────────────────
const QUESTION_OPTIONS = {
  1:  { 5:"Completely related to Program", 4:"Fairly related", 3:"Related to some extent", 2:"Less related", 1:"Not related" },
  2:  { 5:"Highly important", 4:"Fairly important", 3:"Important to some extent", 2:"Less important", 1:"Very less important" },
  3:  { 5:"Up-to-date and adequate", 4:"Up-to-date and fairly adequate", 3:"Up-to-date but not adequate", 2:"Adequate but not up-to-date", 1:"Neither up-to-date nor adequate" },
  4:  { 5:"Contemporary and enhance skills", 4:"Fairly contemporary, enhance skills", 3:"Contemporary but no skill enhance", 2:"Enhance skills but not contemporary", 1:"Neither contemporary nor enhancing" },
  5:  { 5:"Understandable and achievable", 4:"Mostly clear and achievable", 3:"Clear and fairly achievable", 2:"Complex but fairly achievable", 1:"Complex and not achievable", 0:"ILOs not given" },
  6:  { 5:"Completely related to objectives", 4:"Highly related to objectives", 3:"Fairly related to objectives", 2:"Lowly related to objectives", 1:"Unrelated to objectives", 0:"ILOs not given" },
  7:  { 5:"Highly useful for mastery", 4:"Fairly useful for mastery", 3:"Useful to some extent", 2:"Less useful for mastery", 1:"Not useful for mastery" },
  8:  { 5:"Highly appropriate", 4:"Fairly appropriate", 3:"Appropriate to some extent", 2:"Less appropriate", 1:"Not appropriate" },
  9:  { 5:"Very clear and completely related", 4:"Clear and highly related", 3:"Clear and fairly related", 2:"Clear but lowly related", 1:"Unclear and unrelated" },
  10: { 5:"Highly suitable, current Edition", 4:"Highly suitable, not current", 3:"Fairly suitable, current Edition", 2:"Fairly suitable, not current", 1:"Not suitable, old Edition" },
  14: { 5:"Highly Punctual", 4:"Mostly Punctual", 3:"Sometimes Punctual", 2:"Few times Punctual", 1:"Rarely Punctual" },
  15: { 5:"At beginning of semester", 4:"One week after commencement", 3:"Two weeks after commencement", 2:"In middle of semester", 1:"Never given" },
  16: { 5:"Very High", 4:"High", 3:"Average", 2:"Low", 1:"Very Low" },
  17: { 5:"Excellent", 4:"Very Good", 3:"Good", 2:"Not Good", 1:"Not at all good" },
  18: { 5:"Appropriate time to each topic", 4:"Equal time to each topic", 3:"Some chapters not enough time", 2:"More to start, less to end", 1:"No proper time planning" },
  19: { 5:"Excellent", 4:"Very Good", 3:"Good", 2:"Fair", 1:"Poor" },
  20: { 5:"Always", 4:"Mostly", 3:"Sometimes", 2:"Few times", 1:"Rarely" },
  21: { 5:"Always", 4:"Mostly", 3:"Sometimes", 2:"Few times", 1:"Rarely" },
  22: { 5:"Very High", 4:"High", 3:"Moderate", 2:"Less", 1:"Not Fair" },
  23: { 5:"Always orally and on script", 4:"Sometimes oral, always on script", 3:"Sometimes oral and on script", 2:"Never oral, sometimes on script", 1:"Never oral or on script" },
  24: { 5:"Always", 4:"Mostly", 3:"Sometimes", 2:"Few times", 1:"Rarely" },
  25: { 5:"Always teaching and general", 4:"Always general talk only", 3:"Intermittent teaching, always general", 2:"Sometimes teaching and general", 1:"Never speaks Telugu" },
  26: { 5:"Excellent", 4:"Very Good", 3:"Good", 2:"Fair", 1:"Poor" },
  27: { 5:"Excellent", 4:"Very Good", 3:"Good", 2:"Fair", 1:"Poor" },
  28: { 5:"Always", 4:"Mostly", 3:"Sometimes", 2:"Few times", 1:"Rarely" },
  29: { 5:"Completely covered", 4:"Mostly covered", 3:"Few chapters left", 2:"Half only covered", 1:"Poor coverage" },
  30: { 5:"Excellent", 4:"Very Good", 3:"Good", 2:"Fair", 1:"Poor" },
  31: { 5:"Always available", 4:"Available sometimes", 3:"Available few times", 2:"Do not encourage meeting", 1:"Poor" },
};

const COURSE_QUESTIONS = [
  { n:1,  text:"This course is" },
  { n:2,  text:"Course importance for program and employment" },
  { n:3,  text:"Course contents are" },
  { n:4,  text:"Course objectives are" },
  { n:5,  text:"Course ILOs are (achievability)" },
  { n:6,  text:"Course ILOs are (relation to objectives)" },
  { n:7,  text:"Teaching methods used in the course" },
  { n:8,  text:"Assessment methods prescribed by course outline are" },
  { n:9,  text:"Exams' & quizzes' questions clarity & relevance" },
  { n:10, text:"Text book used is the" },
];
const COURSE_TEXT_QUESTIONS = [
  { n:11, label:"Usefulness" },
  { n:12, label:"Contents" },
  { n:13, label:"Suggestions" },
];
const FACULTY_QUESTIONS = [
  { n:14, text:"Punctuality to the class" },
  { n:15, text:"Provided course Plan" },
  { n:16, text:"Instructor's knowledge in the subject is" },
  { n:17, text:"Planning the sequence of course delivery is" },
  { n:18, text:"Time given to teach each topic" },
  { n:19, text:"Explanation of the concepts is" },
  { n:20, text:"Dictates notes in the class" },
  { n:21, text:"Faculty attends to individual student needs" },
  { n:22, text:"Fairness in grading of answers" },
  { n:23, text:"Gives feedback on Exams/Quizzes/Assignments/Projects" },
  { n:24, text:"Faculty encourages students to ask questions/doubts" },
  { n:25, text:"The faculty member uses Telugu in the classroom" },
  { n:26, text:"Maintaining discipline in the class" },
  { n:27, text:"Behaviour with the students" },
  { n:28, text:"Encourages and motivates students towards regular studies" },
  { n:29, text:"Coverage of Course syllabus" },
  { n:30, text:"Effectiveness of Usage of Chalk/White Board and/or PPT" },
  { n:31, text:"Meeting the Faculty member after class hours" },
];
const FACULTY_TEXT_QUESTIONS = [
  { n:32, label:"Strengths" },
  { n:33, label:"Weaknesses" },
  { n:34, label:"Suggestions" },
];

const PIE_COLORS = ["#10B981","#3B82F6","#F59E0B","#F43F5E","#8B5CF6","#64748B"];

function scoreColor(val) {
  if (!val) return "#475569";
  if (val >= 4.5) return "#10B981";
  if (val >= 3.5) return "#3B82F6";
  if (val >= 2.5) return "#F59E0B";
  return "#F43F5E";
}

// ── Custom tooltip — shown OUTSIDE donut, no NaN% ────────────────────────────
function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const { name, value } = payload[0];
  return (
    <div style={{
      background: "#1E293B", border: "1px solid rgba(255,255,255,0.18)",
      borderRadius: 8, padding: "8px 12px",
      boxShadow: "0 4px 20px rgba(0,0,0,0.7)",
      pointerEvents: "none", maxWidth: 220,
    }}>
      <div style={{ color: "#F1F5F9", fontWeight: 700, fontSize: 12, marginBottom: 2 }}>{name}</div>
      <div style={{ color: "#94A3B8", fontSize: 11 }}>{value} vote{value !== 1 ? "s" : ""}</div>
    </div>
  );
}

// ── Overall stat card ─────────────────────────────────────────────────────────
function StatCard({ label, value, sub, accent }) {
  const isScore = typeof value === "number" && value > 0 && value <= 5;
  const color   = accent || scoreColor(isScore ? value : null);
  return (
    <div style={{
      background:"rgba(255,255,255,0.03)", border:`1px solid ${color}33`,
      borderTop:`3px solid ${color}`, borderRadius:14,
      padding:"18px 22px", textAlign:"center", flex:1, minWidth:140,
    }}>
      <div style={{ fontSize:38, fontWeight:800, color, lineHeight:1 }}>
        {isScore ? value.toFixed(2) : (value ?? "—")}
      </div>
      <div style={{ color:"#94A3B8", fontSize:12, marginTop:6, fontWeight:600 }}>{label}</div>
      {sub && <div style={{ color:"#475569", fontSize:11, marginTop:3 }}>{sub}</div>}
    </div>
  );
}

// ── Per-question donut — voting shown OUTSIDE donut as legend ─────────────────
function QuestionDonut({ qNum, text, qData }) {
  const avg   = qData?.avg;
  const dist  = qData?.dist || {};
  const opts  = QUESTION_OPTIONS[qNum] || {};
  const color = scoreColor(avg);

  const pieData = Object.entries(opts)
    .map(([s, label]) => ({ score: Number(s), name: label, value: dist[Number(s)] || 0 }))
    .filter(d => d.value > 0)
    .sort((a, b) => b.score - a.score);

  return (
    <div style={{
      background:"rgba(255,255,255,0.025)", border:"1px solid rgba(255,255,255,0.07)",
      borderRadius:12, padding:"16px 14px",
      display:"flex", flexDirection:"column", alignItems:"center", gap:10,
    }}>
      {/* Donut */}
      <div style={{ position:"relative", width:110, height:110, flexShrink:0 }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={pieData.length ? pieData : [{ name:"No responses", value:1 }]}
              dataKey="value" cx="50%" cy="50%"
              innerRadius={33} outerRadius={50}
              paddingAngle={pieData.length > 1 ? 2 : 0}
              startAngle={90} endAngle={-270}
            >
              {(pieData.length ? pieData : [{ name:"No responses", value:1 }]).map((_, idx) => (
                <Cell key={idx} fill={pieData.length ? PIE_COLORS[idx % PIE_COLORS.length] : "#1E293B"} />
              ))}
            </Pie>
            {/* Tooltip outside donut — position="right" keeps it from going inside */}
            <Tooltip content={<CustomTooltip />} position={{ x: 115, y: 30 }} />
          </PieChart>
        </ResponsiveContainer>
        {/* Center avg */}
        <div style={{
          position:"absolute", inset:0,
          display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
          pointerEvents:"none",
        }}>
          <span style={{ color, fontWeight:800, fontSize:17, lineHeight:1 }}>
            {avg ? avg.toFixed(1) : "—"}
          </span>
          <span style={{ color:"#475569", fontSize:9, marginTop:1 }}>/ 5</span>
        </div>
      </div>

      {/* Question label */}
      <div style={{ textAlign:"center", width:"100%" }}>
        <div style={{ color:"#64748B", fontSize:10, marginBottom:3 }}>Q{qNum}</div>
        <div style={{ color:"#CBD5E1", fontSize:12, fontWeight:500, marginBottom:8, lineHeight:1.4, minHeight:30 }}>
          {text}
        </div>
        {/* Vote legend OUTSIDE donut */}
        <div style={{ display:"flex", flexWrap:"wrap", gap:4, justifyContent:"center" }}>
          {pieData.length > 0
            ? pieData.map((d, idx) => (
                <div key={idx} style={{
                  display:"flex", alignItems:"center", gap:4,
                  background:"rgba(255,255,255,0.05)",
                  borderRadius:5, padding:"2px 7px",
                }}>
                  <div style={{ width:7, height:7, borderRadius:"50%", background:PIE_COLORS[idx % PIE_COLORS.length], flexShrink:0 }} />
                  <span style={{ color:"#94A3B8", fontSize:10 }}>
                    {d.name}: <b style={{ color:"#E2E8F0" }}>{d.value}</b>
                  </span>
                </div>
              ))
            : <span style={{ color:"#334155", fontSize:11 }}>No responses yet</span>
          }
        </div>
      </div>
    </div>
  );
}

// ── Text summary block ────────────────────────────────────────────────────────
function TextSummaryBlock({ label, qNum, summary }) {
  return (
    <div style={{
      marginBottom:16, padding:"14px 18px",
      background:"rgba(255,255,255,0.025)",
      borderRadius:10, border:"1px solid rgba(255,255,255,0.06)",
    }}>
      <div style={{ color:"#94A3B8", fontSize:12, fontWeight:600, marginBottom:8, textTransform:"uppercase", letterSpacing:"0.05em" }}>
        Q{qNum} — {label}
      </div>
      {summary
        ? <div style={{ color:"#CBD5E1", fontSize:13, lineHeight:1.7 }}>{summary}</div>
        : <div style={{ color:"#334155", fontSize:13, fontStyle:"italic" }}>No Feedback Has Given</div>
      }
    </div>
  );
}

// ── Validate academic year format YYYY-YY ─────────────────────────────────────
function validateAcYear(val) {
  const m = val.trim().match(/^(\d{4})-(\d{2})$/);
  if (!m) return "Format must be YYYY-YY e.g. 2025-26";
  const start = parseInt(m[1]);
  const end   = parseInt(m[2]);
  if (end !== (start + 1) % 100) return `${start} should pair with ${String(start+1).slice(-2)}`;
  return null;
}

// ── Excel download helper using SheetJS CDN ───────────────────────────────────
async function downloadExcel(rows, filename) {
  // Load SheetJS from CDN dynamically
  const script = document.createElement("script");
  script.src = "https://cdn.sheetjs.com/xlsx-0.20.1/package/dist/xlsx.full.min.js";
  script.onload = () => {
    const wb = window.XLSX.utils.book_new();
    const ws = window.XLSX.utils.aoa_to_sheet(rows);
    // Auto column widths
    const colWidths = rows[0].map((_, ci) => ({
      wch: Math.max(...rows.map(r => String(r[ci] ?? "").length), 10),
    }));
    ws["!cols"] = colWidths;
    window.XLSX.utils.book_append_sheet(wb, ws, "Report");
    window.XLSX.writeFile(wb, filename);
  };
  if (!window.XLSX) {
    document.head.appendChild(script);
    await new Promise(r => { script.onload = r; });
  }
  const wb = window.XLSX.utils.book_new();
  const ws = window.XLSX.utils.aoa_to_sheet(rows);
  const colWidths = rows[0].map((_, ci) => ({
    wch: Math.max(...rows.map(r => String(r[ci] ?? "").length), 10),
  }));
  ws["!cols"] = colWidths;
  window.XLSX.utils.book_append_sheet(wb, ws, "Report");
  window.XLSX.writeFile(wb, filename);
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function AnalyticsPage() {
  const [forms, setForms]               = useState([]);
  const [selectedForm, setSelectedForm] = useState("");
  const [analytics, setAnalytics]       = useState(null);
  const [loading, setLoading]           = useState(false);
  const [summaries, setSummaries]       = useState(null);
  const [summarizing, setSummarizing]   = useState(false);
  const [summaryError, setSummaryError] = useState(null);

  // Download modals
  const [showCourseModal,  setShowCourseModal]  = useState(false);
  const [showFacultyModal, setShowFacultyModal] = useState(false);
  const [dlPeriod,        setDlPeriod]        = useState("MID");
  const [dlFaculty,       setDlFaculty]       = useState("");
  const [dlFacultyPeriod, setDlFacultyPeriod] = useState("MID");
  const [dlAcYear,   setDlAcYear]   = useState("");
  const [dlAcYearErr,setDlAcYearErr]= useState("");
  const [dlLoading,  setDlLoading]  = useState(false);
  const [dlMsg,      setDlMsg]      = useState("");
  const [facultyList,setFacultyList]= useState([]);

  useEffect(() => {
    formsApi.list().then(r => setForms(r.data));
    facultyApi.list().then(r => setFacultyList(r.data));
  }, []);

  useEffect(() => {
    if (!selectedForm) { setAnalytics(null); setSummaries(null); setSummaryError(null); return; }
    setLoading(true); setSummaries(null); setSummaryError(null);
    feedbackApi.getAnalytics(selectedForm)
      .then(r => setAnalytics(r.data))
      .catch(() => setAnalytics(null))
      .finally(() => setLoading(false));
  }, [selectedForm]);

  const selectedFormObj = forms.find(f => f.FormID === +selectedForm);

  // ── AI summarize ────────────────────────────────────────────────────────────
  async function handleSummarizeAll() {
    if (!analytics) return;
    setSummarizing(true); setSummaryError(null);
    try {
      const payload = {
        Q11: analytics.course?.text_responses?.Q11 || [],
        Q12: analytics.course?.text_responses?.Q12 || [],
        Q13: analytics.course?.text_responses?.Q13 || [],
        Q32: analytics.faculty?.text_responses?.Q32 || [],
        Q33: analytics.faculty?.text_responses?.Q33 || [],
        Q34: analytics.faculty?.text_responses?.Q34 || [],
      };
      const { data } = await feedbackApi.summarizeAll(payload);
      setSummaries(data);
    } catch (e) {
      setSummaryError(e.response?.data?.detail || "Summarization failed.");
    } finally {
      setSummarizing(false);
    }
  }

  // ── Course Report Download ──────────────────────────────────────────────────
  // Columns: CourseID, CourseName, AcademicYear, Semester, Section,
  //          TotalResponses, Overall Avg (Q1-Q10)
  async function handleCourseDownload() {
    setDlLoading(true); setDlMsg("");
    try {
      const { data: allForms } = await formsApi.list();
      const filtered = allForms
        .filter(f => f.FeedbackPeriod === dlPeriod && f.FeedbackCount > 0)
        .sort((a, b) =>
          a.AcademicYear.localeCompare(b.AcademicYear) ||
          a.CourseID.localeCompare(b.CourseID) ||
          a.Semester - b.Semester ||
          a.Section.localeCompare(b.Section)
        );

      if (filtered.length === 0) {
        setDlMsg(`No forms with responses found for ${dlPeriod} period.`);
        setDlLoading(false); return;
      }

      const header = [
        "CourseID", "CourseName", "AcademicYear", "Semester", "Section",
        "TotalResponses",
        ...COURSE_QUESTIONS.map(q => `Q${q.n}: ${q.text}`),
        "Overall Avg (Q1-Q10)",
      ];
      const rows = [header];

      for (const f of filtered) {
        const { data: an } = await feedbackApi.getAnalytics(f.FormID);
        const qVals = COURSE_QUESTIONS.map(q => {
          const avg = an.course?.questions?.[`Q${q.n}`]?.avg;
          return avg != null ? Number(avg.toFixed(2)) : 0;
        });
        const overallAvg = an.course?.overall_avg != null
          ? Number(an.course.overall_avg.toFixed(2)) : 0;
        rows.push([
          f.CourseID, f.CourseName, f.AcademicYear,
          f.Semester, f.Section, an.total_responses,
          ...qVals, overallAvg,
        ]);
      }

      await downloadExcel(rows, `Course_Report_${dlPeriod}.xlsx`);
      setShowCourseModal(false);
    } catch (e) {
      setDlMsg("Download failed: " + (e.message || "Unknown error"));
    } finally {
      setDlLoading(false);
    }
  }

  // ── Faculty Report Download ─────────────────────────────────────────────────
  // Columns: CourseID, CourseName, AcademicYear, Semester, Section,
  //          Avg of each faculty question Q14-Q31
  async function handleFacultyDownload() {
    const yearErr = validateAcYear(dlAcYear);
    if (yearErr) { setDlAcYearErr(yearErr); return; }
    if (!dlFaculty) { setDlMsg("Please select a faculty."); return; }
    setDlAcYearErr(""); setDlLoading(true); setDlMsg("");

    try {
      const { data: allForms } = await formsApi.list();
      const filtered = allForms
        .filter(f =>
          f.FacultyID === dlFaculty &&
          f.AcademicYear === dlAcYear.trim() &&
          f.FeedbackPeriod === dlFacultyPeriod &&
          f.FeedbackCount > 0
        )
        .sort((a, b) =>
          a.AcademicYear.localeCompare(b.AcademicYear) ||
          a.CourseID.localeCompare(b.CourseID) ||
          a.Semester - b.Semester ||
          a.Section.localeCompare(b.Section)
        );

      if (filtered.length === 0) {
        setDlMsg(`No feedback found for this faculty in academic year ${dlAcYear}.`);
        setDlLoading(false); return;
      }

      const header = [
        "CourseID", "CourseName", "AcademicYear", "Semester", "Section",
        ...FACULTY_QUESTIONS.map(q => `Q${q.n}: ${q.text}`),
        "Overall Avg (Q14-Q31)",
      ];
      const rows = [header];

      for (const f of filtered) {
        const { data: an } = await feedbackApi.getAnalytics(f.FormID);
        const qVals = FACULTY_QUESTIONS.map(q => {
          const avg = an.faculty?.questions?.[`Q${q.n}`]?.avg;
          return avg != null ? Number(avg.toFixed(2)) : 0;
        });
        const overallAvg = an.faculty?.overall_avg != null
          ? Number(an.faculty.overall_avg.toFixed(2)) : 0;
        rows.push([
          f.CourseID, f.CourseName, f.AcademicYear,
          f.Semester, f.Section,
          ...qVals, overallAvg,
        ]);
      }

      const chosenFaculty = facultyList.find(f => f.FacultyID === dlFaculty);
      const fname = chosenFaculty?.Name?.replace(/\s+/g, "_") || dlFaculty;
      await downloadExcel(rows, `Faculty_Report_${fname}_${dlAcYear}.xlsx`);
      setShowFacultyModal(false);
    } catch (e) {
      setDlMsg("Download failed: " + (e.message || "Unknown error"));
    } finally {
      setDlLoading(false);
    }
  }

  const inpStyle = {
    width:"100%", background:"#0D1829", border:"1px solid rgba(255,255,255,0.12)",
    borderRadius:8, padding:"9px 12px", color:"#E2E8F0", fontSize:14,
    outline:"none", boxSizing:"border-box", fontFamily:"inherit",
  };

  return (
    <PageShell title="Form Analytics" subtitle="View detailed feedback analysis per form">

      {/* ── Download buttons ─────────────────────────────────────── */}
      <Panel style={{ marginBottom:28 }}>
        <div style={{ color:"#E2E8F0", fontWeight:700, fontSize:15, marginBottom:14 }}>📥 Download Reports</div>
        <div style={{ display:"flex", gap:12, flexWrap:"wrap" }}>
          <Btn variant="success" onClick={() => { setDlMsg(""); setShowCourseModal(true); }}>
            ⬇ Course Report (.xlsx)
          </Btn>
          <Btn variant="primary" onClick={() => { setDlMsg(""); setShowFacultyModal(true); }}>
            ⬇ Faculty Report (.xlsx)
          </Btn>
        </div>
      </Panel>

      {/* ── Form selector ───────────────────────────────────────── */}
      <div style={{ marginBottom:24 }}>
        <Select value={selectedForm} onChange={e => setSelectedForm(e.target.value)} style={{ width:"100%" }}>
          <option value="">— Select a form to view analytics —</option>
          {forms
            .slice().sort((a,b) => a.Semester - b.Semester || a.Section.localeCompare(b.Section))
            .map(f => (
              <option key={f.FormID} value={f.FormID}>
                [{f.FeedbackPeriod}] {f.Title} {f.AcademicYear} (Sem {f.Semester} / Sec {f.Section}) — {f.FeedbackCount} responses
              </option>
            ))
          }
        </Select>
      </div>

      {!selectedForm && (
        <Panel style={{ textAlign:"center", padding:60 }}>
          <div style={{ fontSize:40 }}>📊</div>
          <div style={{ color:"#475569", marginTop:12 }}>Select a form above to view detailed analytics</div>
        </Panel>
      )}

      {loading && <Spinner />}

      {analytics && selectedFormObj && (
        <>
          {/* Form info */}
          <div style={{ display:"flex", gap:10, flexWrap:"wrap", alignItems:"center", marginBottom:20 }}>
            <Badge color={selectedFormObj.FeedbackPeriod==="MID" ? "violet" : "amber"}>{selectedFormObj.FeedbackPeriod}</Badge>
            <Badge color={selectedFormObj.SubjectType==="Core" ? "blue" : "amber"}>{selectedFormObj.SubjectType}</Badge>
            <span style={{ color:"#94A3B8", fontSize:13 }}>{selectedFormObj.CourseName} — {selectedFormObj.FacultyName}</span>
            <span style={{ color:"#475569", fontSize:13 }}>Sem {selectedFormObj.Semester} / Sec {selectedFormObj.Section}</span>
          </div>

          {/* Stats */}
          <div style={{ display:"flex", gap:14, marginBottom:28, flexWrap:"wrap" }}>
            <StatCard label="Total Enrolled"    value={analytics.total_enrolled ?? "—"}      sub="students in course"   accent="#3B82F6" />
            <StatCard label="Responded"         value={analytics.total_responses}             sub="submitted feedback"   accent="#10B981" />
            <StatCard label="Not Responded"     value={analytics.not_responded ?? "—"}        sub="yet to submit"        accent={analytics.not_responded > 0 ? "#F43F5E" : "#475569"} />
            <StatCard label="Course Avg"        value={analytics.course?.overall_avg}         sub="Q1 – Q10" />
            <StatCard label="Faculty Avg"       value={analytics.faculty?.overall_avg}        sub="Q14 – Q31" />
          </div>

          {/* Course donuts */}
          <Panel style={{ marginBottom:24 }}>
            <div style={{ color:"#10B981", fontWeight:700, fontSize:16, marginBottom:20 }}>📚 Course Feedback — Q1 to Q10</div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:14 }}>
              {COURSE_QUESTIONS.map(q => (
                <QuestionDonut key={q.n} qNum={q.n} text={q.text} qData={analytics.course?.questions?.[`Q${q.n}`]} />
              ))}
            </div>
          </Panel>

          {/* Course text summaries */}
          <Panel style={{ marginBottom:24 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:18 }}>
              <div style={{ color:"#10B981", fontWeight:700, fontSize:15 }}>📝 Course Text Feedback Summary</div>
              {summaries === null && (
                <Btn size="sm" variant="success" onClick={handleSummarizeAll} disabled={summarizing}>
                  {summarizing ? "Summarizing all…" : "✨ Show Summary"}
                </Btn>
              )}
            </div>
            {summaryError && <div style={{ color:"#F87171", fontSize:12, marginBottom:12 }}>{summaryError}</div>}
            {summaries === null
              ? <div style={{ color:"#334155", fontSize:13, fontStyle:"italic", textAlign:"center", padding:"20px 0" }}>
                  Click "Show Summary" to generate AI summaries for all text feedback.
                </div>
              : COURSE_TEXT_QUESTIONS.map(q => (
                  <TextSummaryBlock key={q.n} qNum={q.n} label={q.label} summary={summaries[`Q${q.n}`]} />
                ))
            }
          </Panel>

          {/* Faculty donuts */}
          <Panel style={{ marginBottom:24 }}>
            <div style={{ color:"#3B82F6", fontWeight:700, fontSize:16, marginBottom:20 }}>👨‍🏫 Faculty Feedback — Q14 to Q31</div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:14 }}>
              {FACULTY_QUESTIONS.map(q => (
                <QuestionDonut key={q.n} qNum={q.n} text={q.text} qData={analytics.faculty?.questions?.[`Q${q.n}`]} />
              ))}
            </div>
          </Panel>

          {/* Faculty text summaries */}
          <Panel style={{ marginBottom:24 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:18 }}>
              <div style={{ color:"#3B82F6", fontWeight:700, fontSize:15 }}>📝 Faculty Text Feedback Summary</div>
              {summaries === null && (
                <Btn size="sm" variant="primary" onClick={handleSummarizeAll} disabled={summarizing}>
                  {summarizing ? "Summarizing all…" : "✨ Show Summary"}
                </Btn>
              )}
            </div>
            {summaryError && <div style={{ color:"#F87171", fontSize:12, marginBottom:12 }}>{summaryError}</div>}
            {summaries === null
              ? <div style={{ color:"#334155", fontSize:13, fontStyle:"italic", textAlign:"center", padding:"20px 0" }}>
                  Click "Show Summary" above to generate AI summaries for all text feedback.
                </div>
              : FACULTY_TEXT_QUESTIONS.map(q => (
                  <TextSummaryBlock key={q.n} qNum={q.n} label={q.label} summary={summaries[`Q${q.n}`]} />
                ))
            }
          </Panel>
        </>
      )}

      {analytics && analytics.total_responses === 0 && (
        <Panel style={{ textAlign:"center", padding:40 }}>
          <div style={{ color:"#475569" }}>No feedback submitted yet for this form.</div>
        </Panel>
      )}

      {/* ── Course Report Modal ──────────────────────────────────── */}
      <Modal open={showCourseModal} onClose={() => setShowCourseModal(false)} title="Download Course Report" width={420}>
        <p style={{ color:"#94A3B8", fontSize:13, marginBottom:18 }}>
          Downloads all course feedback for the selected period, ordered by Academic Year → Semester → Section.
          Only forms with at least 1 response are included.
        </p>
        <Field label="Feedback Period">
          <select value={dlPeriod} onChange={e => setDlPeriod(e.target.value)} style={inpStyle}>
            <option value="MID">MID</option>
            <option value="END">END</option>
          </select>
        </Field>
        {dlMsg && <div style={{ color:"#F87171", fontSize:12, marginBottom:10 }}>{dlMsg}</div>}
        <div style={{ display:"flex", gap:10, justifyContent:"flex-end", marginTop:20 }}>
          <Btn variant="ghost" onClick={() => setShowCourseModal(false)}>Cancel</Btn>
          <Btn variant="success" onClick={handleCourseDownload} disabled={dlLoading}>
            {dlLoading ? "Preparing…" : "⬇ Download Excel"}
          </Btn>
        </div>
      </Modal>

      {/* ── Faculty Report Modal ─────────────────────────────────── */}
      <Modal open={showFacultyModal} onClose={() => setShowFacultyModal(false)} title="Download Faculty Report" width={460}>
        <p style={{ color:"#94A3B8", fontSize:13, marginBottom:18 }}>
          Downloads faculty feedback for a specific faculty member and academic year.
          Only forms with at least 1 response are included.
        </p>
        <Field label="Select Faculty">
          <select value={dlFaculty} onChange={e => setDlFaculty(e.target.value)} style={inpStyle}>
            <option value="">— Select a faculty member —</option>
            {facultyList.map(f => (
              <option key={f.FacultyID} value={f.FacultyID}>{f.Name} — {f.Department}</option>
            ))}
          </select>
        </Field>
        <Field label="Feedback Period">
          <select value={dlFacultyPeriod} onChange={e => setDlFacultyPeriod(e.target.value)} style={inpStyle}>
            <option value="MID">MID</option>
            <option value="END">END</option>
          </select>
        </Field>
        <Field label="Academic Year" hint="Format: YYYY-YY e.g. 2025-26">
          <input
            value={dlAcYear}
            onChange={e => { setDlAcYear(e.target.value); setDlAcYearErr(""); }}
            placeholder="e.g. 2025-26"
            style={{
              ...inpStyle,
              ...(dlAcYearErr ? { borderColor:"rgba(239,68,68,0.6)", boxShadow:"0 0 0 3px rgba(239,68,68,0.12)" } : {}),
            }}
          />
          {dlAcYearErr && (
            <div style={{ color:"#F87171", fontSize:12, marginTop:5, display:"flex", alignItems:"center", gap:5 }}>
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                <circle cx="8" cy="8" r="7" stroke="#F87171" strokeWidth="1.5"/>
                <path d="M8 5v3M8 11v.5" stroke="#F87171" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              {dlAcYearErr}
            </div>
          )}
        </Field>
        {dlMsg && <div style={{ color:"#F87171", fontSize:12, marginBottom:10 }}>{dlMsg}</div>}
        <div style={{ display:"flex", gap:10, justifyContent:"flex-end", marginTop:20 }}>
          <Btn variant="ghost" onClick={() => setShowFacultyModal(false)}>Cancel</Btn>
          <Btn variant="primary" onClick={handleFacultyDownload} disabled={dlLoading}>
            {dlLoading ? "Preparing…" : "⬇ Download Excel"}
          </Btn>
        </div>
      </Modal>

    </PageShell>
  );
}