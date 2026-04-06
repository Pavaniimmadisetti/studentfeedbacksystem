import { useState, useEffect, useRef } from "react";
import { assignApi, coursesApi, facultyApi } from "../api/index";
import { PageShell, Btn, Modal, Field, Input, Select, DataTable, Badge, FilterBar, ConfirmDialog, Toast, Spinner, Panel, MiniStat } from "../components/UI";


const SEMESTERS = [1,2,3,4,5,6,7,8];
const now = new Date().getFullYear();
const DEFAULT_ACADEMIC_YEAR = `${now}-${String(now + 1).slice(-2)}`;

function validateAcademicYear(val) {
  const match = val.trim().match(/^(\d{4})-(\d{2})$/);
  if (!match) return "Academic Year must be in format YYYY-YY (e.g. 2025-26)";
  const startYear = parseInt(match[1]);
  const endSuffix = parseInt(match[2]);
  if (endSuffix !== (startYear + 1) % 100)
    return `${startYear} should pair with ${String(startYear + 1).slice(-2)} (e.g. ${startYear}-${String(startYear + 1).slice(-2)})`;
  return null;
}
function AssignForm({ onSave, onCancel }) {
  const [form, setForm] = useState({ CourseID: "", FacultyID: "", Semester: 1, Section: "A", AcademicYear: DEFAULT_ACADEMIC_YEAR });
  const [courses, setCourses] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [yearError, setYearError] = useState("");
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    coursesApi.list().then(r => setCourses(r.data));
    facultyApi.list().then(r => setFaculty(r.data));
  }, []);

  const selectedCourse = courses.find(c => c.CourseID === form.CourseID);

  async function submit(e) {
    e.preventDefault();
    const err = validateAcademicYear(form.AcademicYear);
    if (err) { setYearError(err); return; }
    setYearError("");
    setSaving(true);
    const payload = { ...form, Section: selectedCourse?.CourseType === "Elective" ? "Z" : form.Section };
    try { await onSave(payload); } finally { setSaving(false); }
  }

  return (
    <form onSubmit={submit}>
      <Field label="Course">
        <Select required value={form.CourseID} onChange={e => set("CourseID", e.target.value)}>
          <option value="">Select course…</option>
          {courses.map(c => <option key={c.CourseID} value={c.CourseID}>{c.CourseName} ({c.CourseType})</option>)}
        </Select>
      </Field>
      <Field label="Faculty">
        <Select required value={form.FacultyID} onChange={e => set("FacultyID", e.target.value)}>
          <option value="">Select faculty…</option>
          {faculty.map(f => <option key={f.FacultyID} value={f.FacultyID}>{f.Name} — {f.Department}</option>)}
        </Select>
      </Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
        <Field label="Semester">
          <Select value={form.Semester} onChange={e => set("Semester", +e.target.value)}>
            {SEMESTERS.map(s => <option key={s} value={s}>Sem {s}</option>)}
          </Select>
        </Field>
        <Field label="Section" hint={selectedCourse?.CourseType === "Elective" ? "Auto: Z for elective" : ""}>
          <Input value={selectedCourse?.CourseType === "Elective" ? "Z (auto)" : form.Section} onChange={e => set("Section", e.target.value.toUpperCase())} disabled={selectedCourse?.CourseType === "Elective"} />
        </Field>
        <Field label="Academic Year" hint="Format: YYYY-YY e.g. 2025-26">
          <Input
            required
            value={form.AcademicYear}
            onChange={e => { set("AcademicYear", e.target.value); setYearError(""); }}
            style={yearError ? { borderColor: "#DC2626", boxShadow: "0 0 0 3px rgba(220,38,38,0.1)" } : {}}
          />
          {yearError && (
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6, color: "#991B1B", fontSize: 13 }}>
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
                <circle cx="8" cy="8" r="7" stroke="#DC2626" strokeWidth="1.5"/>
                <path d="M8 5v3M8 11v.5" stroke="#DC2626" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              {yearError}
            </div>
          )}
        </Field>
      </div>
      {selectedCourse?.CourseType === "Core" && (
        <p style={{ color: "#065F46", fontSize: 18, marginBottom: 12 }}>✓ All students in this semester & section will be auto-enrolled</p>
      )}
      {selectedCourse?.CourseType === "Elective" && (
        <p style={{ color: "#92400E", fontSize: 18, marginBottom: 12 }}>⚡ After creating, upload student list for elective enrollment</p>
      )}
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
        <Btn variant="ghost" onClick={onCancel} type="button">Cancel</Btn>
        <Btn type="submit" disabled={saving}>{saving ? "Creating…" : "Create Assignment"}</Btn>
      </div>
    </form>
  );
}

export default function AssignCoursesPage() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ semester: "", section: "" });
  const [modal, setModal] = useState(null);
  const [selected, setSelected] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);
  const [electiveFile, setElectiveFile] = useState(null);
  const [electiveResult, setElectiveResult] = useState(null);
  const [electiveLoading, setElectiveLoading] = useState(false);
  const [faculty, setFaculty] = useState([]);
  const [newFacultyID, setNewFacultyID] = useState("");
  const fileRef = useRef();

  function showToast(m, t = "success") { setToast({ message: m, type: t }); setTimeout(() => setToast(null), 4000); }

  async function load() {
    setLoading(true);
    try {
      const params = {};
      if (filters.semester) params.semester = filters.semester;
      if (filters.section)  params.section  = filters.section;
      const { data } = await assignApi.list(params);
      setAssignments(data);
    } catch { showToast("Failed to load", "error"); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [filters]);

  async function handleCreate(form) {
    try { await assignApi.create(form); showToast("Assignment created"); setModal(null); load(); }
    catch (e) { showToast(e.response?.data?.detail || "Create failed", "error"); }
  }

  async function handleUpdateFaculty() {
    if (!newFacultyID) return;
    try { await assignApi.update(selected.AssignFacultyID, { FacultyID: newFacultyID }); showToast("Faculty updated"); setModal(null); load(); }
    catch (e) { showToast(e.response?.data?.detail || "Update failed", "error"); }
  }

  async function handleDelete() {
    try { await assignApi.delete(deleteTarget.AssignFacultyID); showToast("Assignment deleted"); setDeleteTarget(null); load(); }
    catch (e) { showToast(e.response?.data?.detail || "Delete failed", "error"); setDeleteTarget(null); }
  }

  async function handleElectiveUpload() {
    if (!electiveFile) return;
    setElectiveLoading(true);
    try { const { data } = await assignApi.uploadElective(selected.AssignFacultyID, electiveFile); setElectiveResult(data); load(); }
    catch (e) { showToast(e.response?.data?.detail || "Upload failed", "error"); }
    finally { setElectiveLoading(false); }
  }

  function openEditModal(row) {
    setSelected(row); setNewFacultyID(row.FacultyID);
    facultyApi.list().then(r => setFaculty(r.data));
    setModal("edit");
  }

  const columns = [
    { label: "Course", render: r => <div><div style={{ color: "var(--text-primary)", fontWeight: 500 }}>{r.CourseName}</div><div style={{ color: "var(--text-secondary)", fontSize: 13 }}>{r.CourseID}</div></div> },
    { label: "Type", render: r => <Badge color={r.CourseType === "Core" ? "blue" : "amber"}>{r.CourseType}</Badge> },
    { label: "Faculty", render: r => <div><div style={{ color: "var(--text-primary)" }}>{r.FacultyName}</div><div style={{ color: "var(--text-secondary)", fontSize: 13 }}>{r.FacultyID}</div></div> },
    { label: "Sem", render: r => <Badge color="blue">Sem {r.Semester}</Badge> },
    { label: "Section", render: r => <Badge color="green">{r.Section}</Badge> },
    { label: "Year", key: "AcademicYear" },
    { label: "Actions", render: r => (
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <Btn size="sm" variant="ghost" onClick={() => openEditModal(r)}>Edit Faculty</Btn>
        {r.CourseType === "Elective" && <Btn size="sm" variant="warning" onClick={() => { setSelected(r); setElectiveResult(null); setElectiveFile(null); setModal("elective"); }}>Upload Students</Btn>}
        <Btn size="sm" variant="danger" onClick={() => setDeleteTarget(r)}>Delete</Btn>
      </div>
    )},
  ];

  return (
    <PageShell title="Assign Courses" subtitle={`${assignments.length} assignments`} actions={<Btn onClick={() => setModal("create")}>+ New Assignment</Btn>}>
      <FilterBar>
        <Select value={filters.semester} onChange={e => setFilters(p => ({ ...p, semester: e.target.value }))} style={{ width: 150 }}>
          <option value="">All Semesters</option>
          {SEMESTERS.map(s => <option key={s} value={s}>Semester {s}</option>)}
        </Select>
        <Select value={filters.section} onChange={e => setFilters(p => ({ ...p, section: e.target.value }))} style={{ width: 130 }}>
          <option value="">All Sections</option>
          {"ABCDEFGHIJZ".split("").map(s => <option key={s} value={s}>{s}</option>)}
        </Select>
      </FilterBar>
      <Panel>{loading ? <Spinner /> : <DataTable columns={columns} rows={assignments} emptyMsg="No assignments found." />}</Panel>

      <Modal open={modal === "create"} onClose={() => setModal(null)} title="Create Course Assignment" width={560}>
        <AssignForm onSave={handleCreate} onCancel={() => setModal(null)} />
      </Modal>

      <Modal open={modal === "edit"} onClose={() => setModal(null)} title="Change Faculty">
        <Field label="Select New Faculty">
          <select style={{ width: "100%", background: "var(--bg-subtle)", border: "1px solid var(--border)", borderRadius: 8, padding: "9px 12px", color: "var(--text-primary)", fontSize: 14 }}
            value={newFacultyID} onChange={e => setNewFacultyID(e.target.value)}>
            {faculty.map(f => <option key={f.FacultyID} value={f.FacultyID}>{f.Name} — {f.Department}</option>)}
          </select>
        </Field>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 16 }}>
          <Btn variant="ghost" onClick={() => setModal(null)}>Cancel</Btn>
          <Btn onClick={handleUpdateFaculty}>Update</Btn>
        </div>
      </Modal>

      <Modal open={modal === "elective"} onClose={() => { setModal(null); setElectiveResult(null); }} title="Upload Elective Students" width={480}>
        {!electiveResult ? (
          <div>
            {/* Instruction */}
            <div style={{ background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 8, padding: "10px 14px", marginBottom: 20, display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 18 }}>ℹ️</span>
              <p style={{ color: "#1D4ED8", fontSize: 14, margin: 0 }}>
                Upload a <strong>.csv</strong> or <strong>.xlsx</strong> file with a column named{" "}
                <code style={{ background: "#DBEAFE", padding: "1px 6px", borderRadius: 4, fontWeight: 700 }}>RegistrationNo</code>
              </p>
            </div>

            {/* Drop zone */}
            <div
              onClick={() => fileRef.current.click()}
              style={{
                border: `2px dashed ${electiveFile ? "#86EFAC" : "#CBD5E1"}`,
                borderRadius: 12,
                padding: "36px 24px",
                textAlign: "center",
                cursor: "pointer",
                background: electiveFile ? "#F0FDF4" : "#FAFAFA",
                marginBottom: 24,
                transition: "all 0.2s",
              }}
            >
              <div style={{ fontSize: 36, marginBottom: 10 }}>
                {electiveFile ? "✅" : "📁"}
              </div>
              <div style={{ color: electiveFile ? "#059669" : "#0F172A", fontSize: 15, fontWeight: 600, marginBottom: 4 }}>
                {electiveFile ? electiveFile.name : "Click to select file"}
              </div>
              <div style={{ color: "#94A3B8", fontSize: 13 }}>
                {electiveFile ? `${(electiveFile.size / 1024).toFixed(1)} KB` : "Supports .csv, .xlsx, .xls"}
              </div>
              <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" style={{ display: "none" }} onChange={e => setElectiveFile(e.target.files[0])} />
            </div>

            {/* Actions */}
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <Btn variant="ghost" onClick={() => { setModal(null); setElectiveFile(null); }}>Cancel</Btn>
              <Btn onClick={handleElectiveUpload} disabled={!electiveFile || electiveLoading}>
                {electiveLoading ? "Uploading…" : "⬆ Upload Students"}
              </Btn>
            </div>
          </div>
        ) : (
          <div>
            <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
              <MiniStat label="Enrolled" value={electiveResult.added} accent="#059669" />
              <MiniStat label="Not Found" value={electiveResult.not_found?.length || 0} accent="#DC2626" />
              <MiniStat label="Already In" value={electiveResult.already_enrolled?.length || 0} accent="#D97706" />
            </div>
            {electiveResult.not_found?.length > 0 && <p style={{ color: "#991B1B", fontSize: 14 }}>Not found: {electiveResult.not_found.join(", ")}</p>}
            <div style={{ marginTop: 20, textAlign: "right" }}><Btn onClick={() => { setModal(null); setElectiveResult(null); }}>Done</Btn></div>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!deleteTarget} title="Delete Assignment" message={`Delete assignment for "${deleteTarget?.CourseName}"? All students enrolled via this assignment will also be removed from CoursesTaken.`} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </PageShell>
  );
}
