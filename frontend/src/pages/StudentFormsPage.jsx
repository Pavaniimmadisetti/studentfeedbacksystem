import { useState, useEffect } from "react";
import { formsApi, feedbackApi } from "../api/index";
import { useAuth } from "../context/AuthContext";
import { Spinner, Badge, Btn, Toast } from "../components/UI";

// A=5, B=4, C=3, D=2, E=1, F=0 (special "not given" option)
const OPTION_SCORE = { A: 5, B: 4, C: 3, D: 2, E: 1, F: 1 };

const COURSE_QUESTIONS = [
  { n: 1, text: "This course is", options: [
    { value: "A", label: "A. Completely related to the Program" },
    { value: "B", label: "B. Fairly related" },
    { value: "C", label: "C. Related to some extent" },
    { value: "D", label: "D. Less related" },
    { value: "E", label: "E. Not related" },
  ]},
  { n: 2, text: "Course importance for program and employment", options: [
    { value: "A", label: "A. Highly important" },
    { value: "B", label: "B. Fairly important" },
    { value: "C", label: "C. Important to some extent" },
    { value: "D", label: "D. Less important" },
    { value: "E", label: "E. Very less important" },
  ]},
  { n: 3, text: "Course contents are", options: [
    { value: "A", label: "A. Up-to-date and adequate" },
    { value: "B", label: "B. Up-to-date and fairly adequate" },
    { value: "C", label: "C. Up-to-date but not adequate" },
    { value: "D", label: "D. Adequate in quantity but not up-to-date" },
    { value: "E", label: "E. Neither up-to-date nor adequate" },
  ]},
  { n: 4, text: "Course objectives are", options: [
    { value: "A", label: "A. Contemporary and enhance skills" },
    { value: "B", label: "B. Fairly contemporary and enhance skills" },
    { value: "C", label: "C. Contemporary but do not enhance skills" },
    { value: "D", label: "D. Enhance skills but not contemporary" },
    { value: "E", label: "E. Neither contemporary nor able to enhance skills" },
  ]},
  { n: 5, text: "Course ILOs are", options: [
    { value: "A", label: "A. Understandable and completely achievable" },
    { value: "B", label: "B. Mostly clear and completely achievable" },
    { value: "C", label: "C. Clear and fairly achievable" },
    { value: "D", label: "D. Complex but fairly achievable" },
    { value: "E", label: "E. Complex and not achievable" },
    { value: "F", label: "F. Course ILOs are not given" },
  ]},
  { n: 6, text: "Course ILOs are", options: [
    { value: "A", label: "A. Completely related to the course objectives" },
    { value: "B", label: "B. Highly related to the course objectives" },
    { value: "C", label: "C. Fairly related to the course objectives" },
    { value: "D", label: "D. Lowly related to the course objectives" },
    { value: "E", label: "E. Unrelated to the course objectives" },
    { value: "F", label: "F. Course ILOs are not given" },
  ]},
  { n: 7, text: "Teaching methods used in the course", options: [
    { value: "A", label: "A. Highly useful to gain mastery in the subject" },
    { value: "B", label: "B. Fairly useful to gain mastery in the subject" },
    { value: "C", label: "C. Useful to some extent to gain mastery in the subject" },
    { value: "D", label: "D. Less useful to gain mastery in the subject" },
    { value: "E", label: "E. Not useful to gain mastery in the subject" },
  ]},
  { n: 8, text: "Assessment methods prescribed by course outline are", options: [
    { value: "A", label: "A. Highly appropriate to its contents" },
    { value: "B", label: "B. Fairly appropriate to its contents" },
    { value: "C", label: "C. Appropriate to its contents to some extent" },
    { value: "D", label: "D. Less appropriate to its contents" },
    { value: "E", label: "E. Not appropriate to its contents" },
  ]},
  { n: 9, text: "Exams' & quizzes' questions are clear & completely relate to course contents.", options: [
    { value: "A", label: "A. Very clear and completely related to the course contents" },
    { value: "B", label: "B. Clear and highly related to the course contents" },
    { value: "C", label: "C. Clear and fairly related to the course contents" },
    { value: "D", label: "D. Clear but lowly related to the course contents" },
    { value: "E", label: "E. Unclear and unrelated to the course contents" },
  ]},
  { n: 10, text: "Text book used is the", options: [
    { value: "A", label: "A. Highly suitable and the current Edition" },
    { value: "B", label: "B. Highly suitable but not the current Edition" },
    { value: "C", label: "C. Fairly suitable and the current Edition" },
    { value: "D", label: "D. Fairly suitable but not the current Edition" },
    { value: "E", label: "E. Not suitable and the old Edition" },
  ]},
  { n: 11, text: "Usefulness:", type: "text" },
  { n: 12, text: "Contents:", type: "text" },
  { n: 13, text: "Suggestions:", type: "text" },
];

const FACULTY_QUESTIONS = [
  { n: 14, text: "Punctuality to the class", options: [
    { value: "A", label: "A. Highly Punctual" },
    { value: "B", label: "B. Mostly Punctual" },
    { value: "C", label: "C. Sometimes Punctual" },
    { value: "D", label: "D. Few times Punctual" },
    { value: "E", label: "E. Rarely Punctual" },
  ]},
  { n: 15, text: "Provided course Plan", options: [
    { value: "A", label: "A. At the beginning of the semester" },
    { value: "B", label: "B. One week after commencement" },
    { value: "C", label: "C. Two weeks after commencement" },
    { value: "D", label: "D. In the middle of the semester" },
    { value: "E", label: "E. Never given" },
  ]},
  { n: 16, text: "Instructor's knowledge in the subject is", options: [
    { value: "A", label: "A. Very High" },
    { value: "B", label: "B. High" },
    { value: "C", label: "C. Average" },
    { value: "D", label: "D. Low" },
    { value: "E", label: "E. Very Low" },
  ]},
  { n: 17, text: "Planning the sequence of course delivery is", options: [
    { value: "A", label: "A. Excellent" },
    { value: "B", label: "B. Very Good" },
    { value: "C", label: "C. Good" },
    { value: "D", label: "D. Not Good" },
    { value: "E", label: "E. Not at all good" },
  ]},
  { n: 18, text: "Time given to teach each topic", options: [
    { value: "A", label: "A. Appropriate time to each topic" },
    { value: "B", label: "B. Given equal time to each topic" },
    { value: "C", label: "C. Some chapters are not given enough time" },
    { value: "D", label: "D. More time to beginning chapters and less time to end chapters" },
    { value: "E", label: "E. No proper planning of time" },
  ]},
  { n: 19, text: "Explanation of the concepts is", options: [
    { value: "A", label: "A. Excellent" },
    { value: "B", label: "B. Very Good" },
    { value: "C", label: "C. Good" },
    { value: "D", label: "D. Fair" },
    { value: "E", label: "E. Poor" },
  ]},
  { n: 20, text: "Dictates notes in the class", options: [
    { value: "A", label: "A. Always" },
    { value: "B", label: "B. Mostly" },
    { value: "C", label: "C. Sometimes" },
    { value: "D", label: "D. Few times" },
    { value: "E", label: "E. Rarely" },
  ]},
  { n: 21, text: "Faculty attends to individual student needs", options: [
    { value: "A", label: "A. Always" },
    { value: "B", label: "B. Mostly" },
    { value: "C", label: "C. Sometimes" },
    { value: "D", label: "D. Few times" },
    { value: "E", label: "E. Rarely" },
  ]},
  { n: 22, text: "Fairness in grading of answers in Exams/Quizzes/Assignments/Projects is", options: [
    { value: "A", label: "A. Very High" },
    { value: "B", label: "B. High" },
    { value: "C", label: "C. Moderate" },
    { value: "D", label: "D. Less" },
    { value: "E", label: "E. Not Fair" },
  ]},
  { n: 23, text: "Gives feedback on Exams/Quizzes/Assignments/Projects", options: [
    { value: "A", label: "A. Always both orally in class and on answer script" },
    { value: "B", label: "B. Sometimes orally in class and always on answer script" },
    { value: "C", label: "C. Sometimes orally in class and sometimes on answer script" },
    { value: "D", label: "D. Never orally in class and sometimes on answer script" },
    { value: "E", label: "E. Never both orally in class or on answer script" },
  ]},
  { n: 24, text: "Faculty encourages students to ask questions/doubts and to be active in the class", options: [
    { value: "A", label: "A. Always" },
    { value: "B", label: "B. Mostly" },
    { value: "C", label: "C. Sometimes" },
    { value: "D", label: "D. Few times" },
    { value: "E", label: "E. Rarely" },
  ]},
  { n: 25, text: "The faculty member uses Telugu in the classroom", options: [
    { value: "A", label: "A. Always both for teaching subject and general talk" },
    { value: "B", label: "B. Always for general talk only" },
    { value: "C", label: "C. Intermittently for teaching and always for general talk" },
    { value: "D", label: "D. Sometimes for teaching and general talk" },
    { value: "E", label: "E. Never speaks in Telugu" },
  ]},
  { n: 26, text: "Maintaining discipline in the class by the faculty member", options: [
    { value: "A", label: "A. Excellent" },
    { value: "B", label: "B. Very Good" },
    { value: "C", label: "C. Good" },
    { value: "D", label: "D. Fair" },
    { value: "E", label: "E. Poor" },
  ]},
  { n: 27, text: "Behaviour with the students", options: [
    { value: "A", label: "A. Excellent" },
    { value: "B", label: "B. Very Good" },
    { value: "C", label: "C. Good" },
    { value: "D", label: "D. Fair" },
    { value: "E", label: "E. Poor" },
  ]},
  { n: 28, text: "Encourages and motivates the students towards regular studies", options: [
    { value: "A", label: "A. Always" },
    { value: "B", label: "B. Mostly" },
    { value: "C", label: "C. Sometimes" },
    { value: "D", label: "D. Few times" },
    { value: "E", label: "E. Rarely" },
  ]},
  { n: 29, text: "Coverage of Course syllabus", options: [
    { value: "A", label: "A. Completely covered" },
    { value: "B", label: "B. Mostly covered" },
    { value: "C", label: "C. Few chapters are left" },
    { value: "D", label: "D. Half only covered" },
    { value: "E", label: "E. Poor" },
  ]},
  { n: 30, text: "Effectiveness of Usage of Chalk/White Board and/or PPT", options: [
    { value: "A", label: "A. Excellent" },
    { value: "B", label: "B. Very Good" },
    { value: "C", label: "C. Good" },
    { value: "D", label: "D. Fair" },
    { value: "E", label: "E. Poor" },
  ]},
  { n: 31, text: "Meeting the Faculty member after class hours or in leisure time", options: [
    { value: "A", label: "A. Always available" },
    { value: "B", label: "B. Available sometimes" },
    { value: "C", label: "C. Available on few times" },
    { value: "D", label: "D. Do not encourage to meet" },
    { value: "E", label: "E. Poor" },
  ]},
  { n: 32, text: "Strengths:", type: "text" },
  { n: 33, text: "Weaknesses:", type: "text" },
  { n: 34, text: "Suggestions:", type: "text" },
];

function McqOptions({ options, value, onChange }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {options.map(opt => {
        const selected = value === opt.value;
        return (
          <div
            key={opt.value}
            onClick={() => onChange(opt.value)}
            style={{
              display: "flex", alignItems: "center", gap: 10, padding: "9px 14px",
              borderRadius: 8, cursor: "pointer", transition: "all 0.15s",
              background: selected ? "rgba(37,99,235,0.15)" : "rgba(255,255,255,0.02)",
              border: `1px solid ${selected ? "rgba(59,130,246,0.5)" : "rgba(255,255,255,0.06)"}`,
            }}
          >
            <div style={{
              width: 18, height: 18, borderRadius: "50%", flexShrink: 0,
              border: `2px solid ${selected ? "#3B82F6" : "#334155"}`,
              background: selected ? "#3B82F6" : "transparent",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              {selected && <div style={{ width: 7, height: 7, borderRadius: "50%", background: "white" }} />}
            </div>
            <span style={{ color: selected ? "#E2E8F0" : "#94A3B8", fontSize: 13 }}>{opt.label}</span>
          </div>
        );
      })}
    </div>
  );
}

function FeedbackForm({ form, studentId, onDone }) {
  const initAnswers = {};
  [...COURSE_QUESTIONS, ...FACULTY_QUESTIONS].forEach(q => { initAnswers[`Question${q.n}`] = q.type === "text" ? "" : null; });
  const [answers, setAnswers] = useState(initAnswers);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  function showToast(m, t = "success") { setToast({ message: m, type: t }); setTimeout(() => setToast(null), 3000); }

  const set = (k, v) => setAnswers(p => ({ ...p, [k]: v }));

  async function handleSubmit(e) {
    e.preventDefault();
    // Validate all numeric questions are answered
    
    const missed = [...COURSE_QUESTIONS, ...FACULTY_QUESTIONS].filter(q => !q.type && !answers[`Question${q.n}`]);
    if (missed.length > 0) { showToast(`Please answer all MCQ questions (${missed.length} remaining)`, "error"); return; }

    const tooLong = [...COURSE_QUESTIONS, ...FACULTY_QUESTIONS].filter(q => q.type === "text" && answers[`Question${q.n}`]?.length > 500);
    if (tooLong.length > 0) {
      showToast(`Q${tooLong[0].n}: Feedback must not exceed 500 characters (currently ${answers[`Question${tooLong[0].n}`].length})`, "error");
      return;
    }
    // Convert letter answers to numeric scores before submitting
    const numericAnswers = {};
    [...COURSE_QUESTIONS, ...FACULTY_QUESTIONS].forEach(q => {
      const val = answers[`Question${q.n}`];
      if (q.type === "text") {
        numericAnswers[`Question${q.n}`] = val || null;
      } else {
        numericAnswers[`Question${q.n}`] = val ? (OPTION_SCORE[val] ?? null) : null;
      }
    });

    setSubmitting(true);
    try {
      await feedbackApi.submit({
        FormID: form.FormID, StudentID: studentId, CourseID: form.CourseID, FacultyID: form.FacultyID,
        ...numericAnswers,
      });
      onDone();
    } catch (e) { showToast(e.response?.data?.detail || "Submission failed", "error"); }
    finally { setSubmitting(false); }
  }

  const progress = [...COURSE_QUESTIONS, ...FACULTY_QUESTIONS].filter(q => !q.type && answers[`Question${q.n}`]).length;
  const total = [...COURSE_QUESTIONS, ...FACULTY_QUESTIONS].filter(q => !q.type).length;

  return (
    <form onSubmit={handleSubmit} style={{ fontFamily: "'DM Sans','Segoe UI',sans-serif" }}>
      <div style={{ position: "sticky", top: 0, background: "#0D1526", borderBottom: "1px solid rgba(255,255,255,0.06)", padding: "12px 0", marginBottom: 24, zIndex: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <span style={{ color: "#94A3B8", fontSize: 13 }}>Progress: {progress}/{total} ratings</span>
          <Badge color={progress === total ? "green" : "amber"}>{Math.round(progress/total*100)}%</Badge>
        </div>
        <div style={{ height: 4, background: "rgba(255,255,255,0.06)", borderRadius: 2 }}>
          <div style={{ height: "100%", width: `${(progress/total)*100}%`, background: "linear-gradient(90deg,#10B981,#3B82F6)", borderRadius: 2, transition: "width 0.3s" }} />
        </div>
      </div>

      {/* Course Questions */}
      <div style={{ color: "#10B981", fontWeight: 700, fontSize: 14, marginBottom: 16, textTransform: "uppercase", letterSpacing: "0.05em" }}>📚 Course Feedback</div>
      {COURSE_QUESTIONS.map(q => (
        <div key={q.n} style={{ marginBottom: 20, padding: "16px 18px", background: "rgba(255,255,255,0.02)", borderRadius: 10, border: "1px solid rgba(255,255,255,0.05)" }}>
          <div style={{ color: "#CBD5E1", fontSize: 14, marginBottom: 12 }}>
            <span style={{ color: "#475569", fontSize: 11, marginRight: 6 }}>Q{q.n}.</span>{q.text}
          </div>
          {q.type === "text" ? (
            <div>
            <textarea
              value={answers[`Question${q.n}`]}
              onChange={e => set(`Question${q.n}`, e.target.value)}
              placeholder="Your answer (optional)…"
              rows={3}
              style={{ width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: "10px 12px", color: "#E2E8F0", fontSize: 13, resize: "vertical", fontFamily: "inherit", boxSizing: "border-box" }}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 4 }}>
                <span style={{
                  fontSize: 12,
                  fontWeight: 500,
                  color: answers[`Question${q.n}`]?.length > 500 ? "#DC2626" : "#94A3B8",
                }}>
                  {answers[`Question${q.n}`]?.length || 0} / 500
                  {answers[`Question${q.n}`]?.length > 500 && " — exceeds limit"}
                </span>
              </div>
            </div>
          ) : (
            <McqOptions options={q.options} value={answers[`Question${q.n}`]} onChange={v => set(`Question${q.n}`, v)} />
          )}
        </div>
      ))}

      {/* Faculty Questions */}
      <div style={{ color: "#3B82F6", fontWeight: 700, fontSize: 14, marginBottom: 16, marginTop: 8, textTransform: "uppercase", letterSpacing: "0.05em" }}>👨‍🏫 Faculty Feedback</div>
      {FACULTY_QUESTIONS.map(q => (
        <div key={q.n} style={{ marginBottom: 20, padding: "16px 18px", background: "rgba(255,255,255,0.02)", borderRadius: 10, border: "1px solid rgba(255,255,255,0.05)" }}>
          <div style={{ color: "#CBD5E1", fontSize: 14, marginBottom: 12 }}>
            <span style={{ color: "#475569", fontSize: 11, marginRight: 6 }}>Q{q.n}.</span>{q.text}
          </div>
          {q.type === "text" ? (
            <div>
            <textarea
              value={answers[`Question${q.n}`]}
              onChange={e => set(`Question${q.n}`, e.target.value)}
              placeholder="Your answer (optional)…"
              rows={3}
              style={{ width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: "10px 12px", color: "#E2E8F0", fontSize: 13, resize: "vertical", fontFamily: "inherit", boxSizing: "border-box" }}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 4 }}>
                <span style={{
                  fontSize: 12,
                  fontWeight: 500,
                  color: answers[`Question${q.n}`]?.length > 500 ? "#DC2626" : "#94A3B8",
                }}>
                  {answers[`Question${q.n}`]?.length || 0} / 500
                  {answers[`Question${q.n}`]?.length > 500 && " — exceeds limit"}
                </span>
            </div>
            </div>
          ) : (
            <McqOptions options={q.options} value={answers[`Question${q.n}`]} onChange={v => set(`Question${q.n}`, v)} />
          )}
        </div>
      ))}

      <Btn type="submit" disabled={submitting} style={{ width: "100%", justifyContent: "center" }}>
        {submitting ? "Submitting…" : "Submit Feedback"}
      </Btn>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </form>
  );
}

export default function StudentFormsPage() {
  const { user } = useAuth();
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeForm, setActiveForm] = useState(null);
  const [toast, setToast] = useState(null);

  function showToast(m, t = "success") { setToast({ message: m, type: t }); setTimeout(() => setToast(null), 3000); }

  async function load() {
    setLoading(true);
    try { const { data } = await formsApi.getActive(user.user_id); setForms(data); }
    catch { showToast("Failed to load forms", "error"); }
    finally { setLoading(false); }
  }
  useEffect(() => { if (user?.user_id) load(); }, [user]);

  if (activeForm) {
    return (
      <div style={{ padding: "32px 36px", background: "#030D0A", minHeight: "100vh", fontFamily: "'DM Sans','Segoe UI',sans-serif" }}>
        <button onClick={() => setActiveForm(null)} style={{ background: "none", border: "none", color: "#64748B", cursor: "pointer", fontSize: 14, marginBottom: 20, display: "flex", alignItems: "center", gap: 6 }}>
          ← Back to forms
        </button>
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ color: "#F1F5F9", fontSize: 20, fontWeight: 700, margin: 0 }}>{activeForm.Title}</h2>
          <p style={{ color: "#475569", fontSize: 13, marginTop: 6 }}>{activeForm.CourseName} · {activeForm.FacultyName} · {activeForm.FeedbackPeriod} Feedback</p>
        </div>
        <FeedbackForm form={activeForm} studentId={user.user_id} onDone={() => { setActiveForm(null); load(); showToast("Feedback submitted! Thank you."); }} />
      </div>
    );
  }

  return (
    <div style={{ padding: "32px 36px", background: "#030D0A", minHeight: "100vh", fontFamily: "'DM Sans','Segoe UI',sans-serif" }}>
      <h1 style={{ color: "#F1F5F9", fontSize: 24, fontWeight: 700, marginBottom: 6 }}>My Feedback Forms</h1>
      <p style={{ color: "#374151", fontSize: 13, marginBottom: 28 }}>Complete your pending feedback forms below</p>

      {loading ? <Spinner /> : (
        <>
          {forms.filter(f => !f.Submitted).length > 0 && (
            <div style={{ marginBottom: 32 }}>
              <div style={{ color: "#F59E0B", fontSize: 13, fontWeight: 700, marginBottom: 12, textTransform: "uppercase", letterSpacing: "0.05em" }}>⏳ Pending</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {forms.filter(f => !f.Submitted).map(f => (
                  <div key={f.FormID} style={{ display: "flex", alignItems: "center", gap: 14, padding: "16px 20px", background: "rgba(245,158,11,0.06)", border: "1px solid rgba(245,158,11,0.2)", borderRadius: 12 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ color: "#E2E8F0", fontWeight: 600 }}>{f.Title}</div>
                      <div style={{ color: "#64748B", fontSize: 12, marginTop: 4 }}>{f.CourseName} · {f.FacultyName}</div>
                      <div style={{ color: "#475569", fontSize: 11, marginTop: 2 }}>Due: {f.ActiveTo}</div>
                    </div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <Badge color="amber">{f.FeedbackPeriod}</Badge>
                      <Btn size="sm" onClick={() => setActiveForm(f)}>Fill Form →</Btn>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {forms.filter(f => f.Submitted).length > 0 && (
            <div>
              <div style={{ color: "#10B981", fontSize: 13, fontWeight: 700, marginBottom: 12, textTransform: "uppercase", letterSpacing: "0.05em" }}>✅ Completed</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {forms.filter(f => f.Submitted).map(f => (
                  <div key={f.FormID} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 20px", background: "rgba(16,185,129,0.04)", border: "1px solid rgba(16,185,129,0.12)", borderRadius: 10 }}>
                    <span style={{ fontSize: 20 }}>✅</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ color: "#94A3B8", fontWeight: 500 }}>{f.Title}</div>
                      <div style={{ color: "#374151", fontSize: 12 }}>{f.CourseName} · {f.FacultyName}</div>
                    </div>
                    <Badge color="green">Submitted</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {forms.length === 0 && (
            <div style={{ textAlign: "center", padding: 60, color: "#374151" }}>
              <div style={{ fontSize: 48 }}>📋</div>
              <div style={{ marginTop: 12, fontSize: 15 }}>No active feedback forms at this time.</div>
            </div>
          )}
        </>
      )}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
