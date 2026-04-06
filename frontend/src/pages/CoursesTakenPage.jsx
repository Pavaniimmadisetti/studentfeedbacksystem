import { useState, useEffect } from "react";
import { coursesTakenApi, assignApi } from "../api/index";
import {
  PageShell, Btn, Modal, Field, Input, Select, DataTable,
  Badge, FilterBar, SearchInput, ConfirmDialog, Toast, Spinner, Panel
} from "../components/UI";

const SEMESTERS = [1,2,3,4,5,6,7,8];
const SECTIONS  = "ABCDEFGHIJ".split("");

function AddEnrollmentModal({ open, onClose, onAdded, showToast }) {
  const [form, setForm]           = useState({ semester: 1, section: "A", courseType: "Core", studentID: "", assignFacultyID: "" });
  const [assignments, setAssigns] = useState([]);
  const [saving, setSaving]       = useState(false);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  // When semester or section changes → reload assignments
  useEffect(() => {
    if (!open) return;
    const section = form.courseType === "Elective" ? "Z" : form.section;
    assignApi.list({ semester: form.semester, section })
      .then(r => {
        setAssigns(r.data.filter(x => x.CourseType === form.courseType));
        set("assignFacultyID", "");
      })
      .catch(() => showToast("Failed to load courses", "error"));
  }, [form.semester, form.section, form.courseType, open]);

  // Auto-set section Z when Elective
  function handleCourseTypeChange(val) {
    set("courseType", val);
    if (val === "Elective") set("section", "Z");
    else set("section", "A");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.assignFacultyID) { showToast("Please select a course", "error"); return; }
    if (!form.studentID)       { showToast("Please select a student", "error"); return; }

    const chosen = assignments.find(a => a.AssignFacultyID === +form.assignFacultyID);
    if (!chosen)               { showToast("Invalid course selection", "error"); return; }

    setSaving(true);
    try {
      await coursesTakenApi.add({
        student_id:        form.studentID,
        assign_faculty_id: form.assignFacultyID,
        course_id:         chosen.CourseID,
      });
      showToast("Student enrolled successfully");
      onAdded();
      onClose();
      setForm({ semester: 1, section: "A", courseType: "Core", studentID: "", assignFacultyID: "" });
    } catch (err) {
      showToast(err.response?.data?.detail || "Enrollment failed", "error");
    } finally {
      setSaving(false);
    }
  }

  const isElective     = form.courseType === "Elective";
  const sectionDisplay = isElective ? "Z" : form.section;

  const inp = {
    width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 8, padding: "9px 12px", color: "#E2E8F0", fontSize: 14,
    outline: "none", boxSizing: "border-box", fontFamily: "inherit",
  };

  return (
    <Modal open={open} onClose={onClose} title="Add Course Enrollment" width={500}>
      <form onSubmit={handleSubmit}>

        {/* Row 1 — Semester + Course Type */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Field label="Semester">
            <Select value={form.semester} onChange={e => set("semester", +e.target.value)}>
              {SEMESTERS.map(s => <option key={s} value={s}>Semester {s}</option>)}
            </Select>
          </Field>
          <Field label="Course Type">
            <Select value={form.courseType} onChange={e => handleCourseTypeChange(e.target.value)}>
              <option value="Core">Core</option>
              <option value="Elective">Elective</option>
            </Select>
          </Field>
        </div>

        {/* Row 2 — Section (auto Z for Elective) */}
        <Field
          label="Section"
          hint={isElective ? "Section is always Z for Elective courses" : ""}
        >
          {isElective ? (
            <input value="Z" disabled style={{ ...inp, opacity: 0.5, cursor: "not-allowed" }} />
          ) : (
            <Select value={form.section} onChange={e => set("section", e.target.value)}>
              {SECTIONS.map(s => <option key={s} value={s}>Section {s}</option>)}
            </Select>
          )}
        </Field>

        {/* Course dropdown — loaded from AssignFaculty based on Sem+Section */}
        <Field label="Course" hint="Courses are loaded from assignments for the selected Semester & Section">
          <Select
            required
            value={form.assignFacultyID}
            onChange={e => set("assignFacultyID", e.target.value)}
          >
            <option value="">— Select a course —</option>
            {assignments.length === 0
              ? <option disabled>No {form.courseType} courses assigned for Sem {form.semester} / Sec {sectionDisplay}</option>
              : assignments.map(a => (
                  <option key={a.AssignFacultyID} value={a.AssignFacultyID}>
                    {a.CourseName} — {a.FacultyName}
                  </option>
                ))
            }
          </Select>
        </Field>

        {/* Student ID — free text input, works for all sections including Elective */}
        <Field label="Student ID" hint="Enter the student's Registration Number manually">
          <Input
            required
            value={form.studentID}
            onChange={e => set("studentID", e.target.value.trim())}
            placeholder="e.g. 22BCE001"
          />
        </Field>

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
          <Btn variant="ghost" onClick={onClose} type="button">Cancel</Btn>
          <Btn type="submit" disabled={saving}>{saving ? "Enrolling…" : "Add Enrollment"}</Btn>
        </div>
      </form>
    </Modal>
  );
}

export default function CoursesTakenPage() {
  const [records, setRecords]         = useState([]);
  const [loading, setLoading]         = useState(true);
  const [filters, setFilters]         = useState({ semester: "", section: "", student_id: "" });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [showAdd, setShowAdd]         = useState(false);
  const [toast, setToast]             = useState(null);

  function showToast(m, t = "success") { setToast({ message: m, type: t }); setTimeout(() => setToast(null), 4000); }

  async function load() {
    setLoading(true);
    try {
      const params = {};
      if (filters.semester)   params.semester   = filters.semester;
      if (filters.section)    params.section    = filters.section;
      if (filters.student_id) params.student_id = filters.student_id;
      const { data } = await coursesTakenApi.list(params);
      setRecords(data);
    } catch { showToast("Failed to load", "error"); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [filters]);

  async function handleDelete() {
    try {
      await coursesTakenApi.delete(deleteTarget.CourseTakenID);
      showToast("Removed"); setDeleteTarget(null); load();
    } catch (e) {
      showToast(e.response?.data?.detail || "Delete failed", "error");
      setDeleteTarget(null);
    }
  }

  const columns = [
    { label: "Student", render: r => (
      <div>
        <div style={{ color: "#E2E8F0", fontWeight: 500 }}>{r.StudentName}</div>
        <div style={{ color: "#475569", fontSize: 11 }}>{r.StudentID}</div>
      </div>
    )},
    { label: "Course", render: r => (
      <div>
        <div style={{ color: "#E2E8F0" }}>{r.CourseName}</div>
        <div style={{ color: "#475569", fontSize: 11 }}>{r.CourseID}</div>
      </div>
    )},
    { label: "Type",    render: r => <Badge color={r.CourseType === "Core" ? "blue" : "amber"}>{r.CourseType}</Badge> },
    { label: "Faculty", render: r => <span style={{ color: "#94A3B8" }}>{r.FacultyName}</span> },
    { label: "Sem",     render: r => <Badge color="blue">Sem {r.Semester}</Badge> },
    { label: "Section", render: r => <Badge color="green">{r.Section}</Badge> },
    { label: "Year",    key: "AcademicYear" },
    { label: "Actions", render: r => (
      <Btn size="sm" variant="danger" onClick={() => setDeleteTarget(r)}>Remove</Btn>
    )},
  ];

  return (
    <PageShell
      title="Courses Taken"
      subtitle={`${records.length} enrollment records`}
      actions={<Btn onClick={() => setShowAdd(true)}>+ Add Enrollment</Btn>}
    >
      <FilterBar>
        <SearchInput
          value={filters.student_id}
          onChange={v => setFilters(p => ({ ...p, student_id: v }))}
          placeholder="Search by student ID…"
        />
        <Select value={filters.semester} onChange={e => setFilters(p => ({ ...p, semester: e.target.value }))} style={{ width: 150 }}>
          <option value="">All Semesters</option>
          {SEMESTERS.map(s => <option key={s} value={s}>Semester {s}</option>)}
        </Select>
        <Select value={filters.section} onChange={e => setFilters(p => ({ ...p, section: e.target.value }))} style={{ width: 130 }}>
          <option value="">All Sections</option>
          {"ABCDEFGHIJZ".split("").map(s => <option key={s} value={s}>{s}</option>)}
        </Select>
        <Btn variant="ghost" size="sm" onClick={() => setFilters({ semester: "", section: "", student_id: "" })}>Clear</Btn>
      </FilterBar>

      <Panel>
        {loading ? <Spinner /> : (
          <DataTable columns={columns} rows={records} emptyMsg="No enrollment records found." />
        )}
      </Panel>

      <AddEnrollmentModal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        onAdded={load}
        showToast={showToast}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Remove Enrollment"
        message={`Remove ${deleteTarget?.StudentName} from "${deleteTarget?.CourseName}"?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </PageShell>
  );
}