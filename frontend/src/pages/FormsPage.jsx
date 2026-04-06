import { useState, useEffect } from "react";
import { formsApi, assignApi } from "../api/index";
import { PageShell, Btn, Modal, Field, Input, Select, DataTable, Badge, FilterBar, ConfirmDialog, Toast, Spinner, Panel } from "../components/UI";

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

export default function FormsPage() {
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ semester: "", section: "" });
  const [modal, setModal] = useState(null);
  const [selected, setSelected] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);
  const [assignments, setAssignments] = useState([]);

  const [singleForm, setSingleForm] = useState({ Title: "", SubjectType: "Core", AcademicYear: DEFAULT_ACADEMIC_YEAR, Semester: 1, Section: "A", FeedbackPeriod: "MID", AssignFacultyID: "", CourseID: "", FacultyID: "", ActiveFrom: "", ActiveTo: "" });
  const [singleYearError, setSingleYearError] = useState("");

  // Bulk state
  const [bulk, setBulk] = useState({ semester: 1, section: "A", academic_year: DEFAULT_ACADEMIC_YEAR, feedback_period: "MID", active_from: "", active_to: "" });
  const [bulkYearError, setBulkYearError] = useState("");
  const [bulkResult, setBulkResult] = useState(null);

  // Edit dates
  const [editDates, setEditDates] = useState({ ActiveFrom: "", ActiveTo: "" });

  function showToast(m, t = "success") { setToast({ message: m, type: t }); setTimeout(() => setToast(null), 4000); }

  async function load() {
    setLoading(true);
    try {
      const params = {};
      if (filters.semester) params.semester = filters.semester;
      if (filters.section) params.section = filters.section;
      const { data } = await formsApi.list(params);
      setForms(data);
    } catch { showToast("Failed to load forms", "error"); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [filters]);

  
  async function loadAssignments(sem, sec, acYear) {
    try {
      const params = { semester: sem, section: sec };
      if (acYear) params.academic_year = acYear;
      const { data } = await assignApi.list(params);
      setAssignments(data);
    } catch {
      setAssignments([]);
    }
  }
  async function handleSingle(e) {
    e.preventDefault();
    const err = validateAcademicYear(singleForm.AcademicYear);
    if (err) { setSingleYearError(err); return; }
    setSingleYearError("");
    try { await formsApi.create(singleForm); showToast("Form created"); setModal(null); load(); }
    catch (err) { showToast(err.response?.data?.detail || "Create failed", "error"); }
  }

  async function handleBulk(e) {
    e.preventDefault();
    const err = validateAcademicYear(bulk.academic_year);
    if (err) { setBulkYearError(err); return; }
    setBulkYearError("");
    try {
      const { data } = await formsApi.bulkCreate({
        semester: bulk.semester, section: bulk.section, academic_year: bulk.academic_year,
        feedback_period: bulk.feedback_period, active_from: bulk.active_from || undefined, active_to: bulk.active_to || undefined,
      });
      setBulkResult(data);
      load();
    } catch (err) { showToast(err.response?.data?.detail || "Bulk create failed", "error"); }
  }

  async function handleUpdateDates() {
    try { await formsApi.update(selected.FormID, { ActiveFrom: editDates.ActiveFrom, ActiveTo: editDates.ActiveTo }); showToast("Dates updated"); setModal(null); load(); }
    catch (err) { showToast(err.response?.data?.detail || "Update failed", "error"); }
  }

  async function handleDelete() {
    try { await formsApi.delete(deleteTarget.FormID); showToast("Form deleted"); setDeleteTarget(null); load(); }
    catch (err) { showToast(err.response?.data?.detail || "Delete failed", "error"); setDeleteTarget(null); }
  }

  const columns = [
    { label: "Title", render: r => <div><div style={{ color: "#0F172A", fontWeight: 600 }}>{r.Title}</div><div style={{ color: "#64748B", fontSize: 12 }}>{r.CourseName}</div></div> },
    { label: "Period", render: r => <Badge color={r.FeedbackPeriod === "MID" ? "violet" : "amber"}>{r.FeedbackPeriod}</Badge> },
    { label: "Type", render: r => <Badge color={r.SubjectType === "Core" ? "blue" : "amber"}>{r.SubjectType}</Badge> },
    { label: "Sem / Sec", render: r => <span style={{ color: "#475569" }}>Sem {r.Semester} / {r.Section}</span> },
    { label: "Faculty", render: r => <span style={{ color: "#475569", fontSize: 13 }}>{r.FacultyName}</span> },
    { label: "Active", render: r => r.IsActive
      ? <Badge color="green">Active</Badge>
      : r.ActiveFrom ? <Badge color="gray">Inactive</Badge> : <Badge color="gray">No Dates</Badge>
    },
    { label: "Responses", render: r => <Badge color="blue">{r.FeedbackCount}</Badge> },
    { label: "From–To", render: r => <span style={{ color: "#64748B", fontSize: 13 }}>{r.ActiveFrom || "—"} → {r.ActiveTo || "—"}</span> },
    { label: "Actions", render: r => (
      <div style={{ display: "flex", gap: 6 }}>
        <Btn size="sm" variant="ghost" onClick={() => { setSelected(r); setEditDates({ ActiveFrom: r.ActiveFrom || "", ActiveTo: r.ActiveTo || "" }); setModal("edit"); }}>Dates</Btn>
        <Btn size="sm" variant="danger" onClick={() => setDeleteTarget(r)}>Delete</Btn>
      </div>
    )},
  ];

  return (
    <PageShell title="Feedback Forms" subtitle={`${forms.length} forms`}
      actions={<>
        <Btn variant="ghost" onClick={() => { setBulkResult(null); setModal("bulk"); }}>⚡ Bulk Create</Btn>
        <Btn onClick={() => setModal("single")}>+ Single Form</Btn>
      </>}
    >
      <FilterBar>
        <Select value={filters.semester} onChange={e => setFilters(p => ({ ...p, semester: e.target.value }))} style={{ width: 150 }}>
          <option value="">All Semesters</option>
          {SEMESTERS.map(s => <option key={s} value={s}>Semester {s}</option>)}
        </Select>
        <Select value={filters.section} onChange={e => setFilters(p => ({ ...p, section: e.target.value }))} style={{ width: 130 }}>
          <option value="">All Sections</option>
          {"ABCDEFGHIJZ".split("").map(s => <option key={s} value={s}>{s}</option>)}
        </Select>
        <Btn variant="ghost" size="sm" onClick={() => setFilters({ semester: "", section: "" })}>Clear</Btn>
      </FilterBar>
      <Panel>{loading ? <Spinner /> : <DataTable columns={columns} rows={forms} emptyMsg="No forms found." />}</Panel>

      {/* Edit Dates Modal */}
      <Modal open={modal === "edit"} onClose={() => setModal(null)} title="Update Active Dates">
        <Field label="Active From"><Input type="date" value={editDates.ActiveFrom} onChange={e => setEditDates(p => ({ ...p, ActiveFrom: e.target.value }))} /></Field>
        <Field label="Active To"><Input type="date" value={editDates.ActiveTo} onChange={e => setEditDates(p => ({ ...p, ActiveTo: e.target.value }))} /></Field>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 16 }}>
          <Btn variant="ghost" onClick={() => setModal(null)}>Cancel</Btn>
          <Btn onClick={handleUpdateDates}>Save</Btn>
        </div>
      </Modal>

      {/* Single Form Modal */}
      <Modal open={modal === "single"} onClose={() => setModal(null)} title="Create Single Form" width={560}>
        <form onSubmit={handleSingle}>
          <Field label="Title"><Input required value={singleForm.Title} onChange={e => setSingleForm(p => ({ ...p, Title: e.target.value }))} /></Field>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Field label="Semester">
                <Select value={singleForm.Semester} onChange={e => {
                const v = +e.target.value;
                const sec = singleForm.SubjectType === "Elective" ? "Z" : singleForm.Section;
                const currentAcYear  = singleForm.AcademicYear;
                setSingleForm(p => ({ ...p, Semester: v, AssignFacultyID: "", CourseID: "", FacultyID: "" }));
                loadAssignments(v, sec, currentAcYear);
              }}>
                {SEMESTERS.map(s => <option key={s} value={s}>Sem {s}</option>)}
              </Select>
            </Field>
            <Field label="Section" hint={singleForm.SubjectType === "Elective" ? "Auto-set to Z for Elective courses" : ""}>
              {singleForm.SubjectType === "Elective" ? (
                <Input
                  value="Z"
                  disabled
                  style={{ opacity: 0.5, cursor: "not-allowed" }}
                />
              ) : (
                <Input
                  value={singleForm.Section}
                  onChange={e => {
                    const v = e.target.value.toUpperCase();
                    const currentSem    = singleForm.Semester;
                    const currentAcYear = singleForm.AcademicYear;
                    setSingleForm(p => ({ ...p, Section: v, AssignFacultyID: "", CourseID: "", FacultyID: "" }));
                    loadAssignments(currentSem, v, currentAcYear);
                  }}
                />
              )}
            </Field>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Field label="Feedback Period">
              <Select value={singleForm.FeedbackPeriod} onChange={e => setSingleForm(p => ({ ...p, FeedbackPeriod: e.target.value }))}>
                <option value="MID">MID</option>
                <option value="END">END</option>
              </Select>
            </Field>
            <Field label="Subject Type">
              <Select value={singleForm.SubjectType} onChange={e => {
                const type = e.target.value;
                const newSection = type === "Elective" ? "Z" : "A";
                const currentSem    = singleForm.Semester;
                const currentAcYear = singleForm.AcademicYear;
                setSingleForm(p => ({ ...p, SubjectType: type, Section: newSection, AssignFacultyID: "", CourseID: "", FacultyID: "" }));
                loadAssignments(currentSem, newSection, currentAcYear);
              }}>
                <option value="Core">Core</option>
                <option value="Elective">Elective</option>
              </Select>
            </Field>
          </div>
          <Field label="Academic Year" hint="Format: YYYY-YY e.g. 2025-26">
            <Input
              required
              value={singleForm.AcademicYear}
              onChange={e => {
                const val = e.target.value;
                const currentSem     = singleForm.Semester;
                const currentSection = singleForm.SubjectType === "Elective" ? "Z" : singleForm.Section;
                setSingleForm(p => ({ ...p, AcademicYear: val, AssignFacultyID: "", CourseID: "", FacultyID: "" }));
                setSingleYearError("");
                if (!validateAcademicYear(val)) {
                  loadAssignments(currentSem, currentSection, val);
                }
              }}
              style={singleYearError ? { borderColor: "#DC2626", boxShadow: "0 0 0 3px rgba(220,38,38,0.1)" } : {}}
            />
            {singleYearError && (
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6, color: "#991B1B", fontSize: 13 }}>
                <svg width="13" height="13" viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
                  <circle cx="8" cy="8" r="7" stroke="#DC2626" strokeWidth="1.5"/>
                  <path d="M8 5v3M8 11v.5" stroke="#DC2626" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
                {singleYearError}
              </div>
            )}
          </Field>

            <Field label="Course Assignment" hint="Courses are loaded based on Semester, Section, Subject Type and Academic Year">
            <Select required value={singleForm.AssignFacultyID} onChange={e => {
              const asgn = assignments.find(a => a.AssignFacultyID === +e.target.value);
              setSingleForm(p => ({ ...p, AssignFacultyID: +e.target.value, CourseID: asgn?.CourseID || "", FacultyID: asgn?.FacultyID || "" }));
            }}>
              <option value="">Select assignment…</option>
              {assignments.length === 0
                ? <option disabled>No courses found — check Semester, Section, Type and Academic Year</option>
                : assignments.filter(a => a.CourseType === singleForm.SubjectType).map(a => (
                    <option key={a.AssignFacultyID} value={a.AssignFacultyID}>{a.CourseName} — {a.FacultyName}</option>
                  ))
              }
            </Select>
          </Field>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Field label="Active From"><Input type="date" value={singleForm.ActiveFrom} onChange={e => setSingleForm(p => ({ ...p, ActiveFrom: e.target.value }))} /></Field>
            <Field label="Active To"><Input type="date" value={singleForm.ActiveTo} onChange={e => setSingleForm(p => ({ ...p, ActiveTo: e.target.value }))} /></Field>
          </div>
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 16 }}>
            <Btn variant="ghost" onClick={() => setModal(null)} type="button">Cancel</Btn>
            <Btn type="submit">Create Form</Btn>
          </div>
        </form>
      </Modal>

      {/* Bulk Create Modal */}
      <Modal open={modal === "bulk"} onClose={() => { setModal(null); setBulkResult(null); }} title="Bulk Create Forms" width={500}>
        {!bulkResult ? (
          <form onSubmit={handleBulk}>
            <p style={{ color: "#475569", fontSize: 14, marginBottom: 16 }}>Creates forms for ALL assigned courses in the selected semester and section.</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Field label="Semester"><Select value={bulk.semester} onChange={e => setBulk(p => ({ ...p, semester: +e.target.value }))}>{SEMESTERS.map(s => <option key={s} value={s}>Sem {s}</option>)}</Select></Field>
              <Field label="Section"><Input value={bulk.section} onChange={e => setBulk(p => ({ ...p, section: e.target.value.toUpperCase() }))} /></Field>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Field label="Academic Year" hint="Format: YYYY-YY e.g. 2025-26">
                <Input
                  required
                  value={bulk.academic_year}
                  onChange={e => { setBulk(p => ({ ...p, academic_year: e.target.value })); setBulkYearError(""); }}
                  style={bulkYearError ? { borderColor: "#DC2626", boxShadow: "0 0 0 3px rgba(220,38,38,0.1)" } : {}}
                />
                {bulkYearError && (
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6, color: "#991B1B", fontSize: 13 }}>
                    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
                      <circle cx="8" cy="8" r="7" stroke="#DC2626" strokeWidth="1.5"/>
                      <path d="M8 5v3M8 11v.5" stroke="#DC2626" strokeWidth="1.5" strokeLinecap="round"/>
                    </svg>
                    {bulkYearError}
                  </div>
                )}
              </Field>
              <Field label="Feedback Period">
                <Select value={bulk.feedback_period} onChange={e => setBulk(p => ({ ...p, feedback_period: e.target.value }))}>
                  <option value="MID">MID</option>
                  <option value="END">END</option>
                </Select>
              </Field>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Field label="Active From"><Input type="date" value={bulk.active_from} onChange={e => setBulk(p => ({ ...p, active_from: e.target.value }))} /></Field>
              <Field label="Active To"><Input type="date" value={bulk.active_to} onChange={e => setBulk(p => ({ ...p, active_to: e.target.value }))} /></Field>
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 16 }}>
              <Btn variant="ghost" onClick={() => setModal(null)} type="button">Cancel</Btn>
              <Btn type="submit">Create All Forms</Btn>
            </div>
          </form>
        ) : (
          <div>
            <div style={{ color: "#059669", fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Done!</div>
            <p style={{ color: "#475569", fontSize: 14 }}>Created: {bulkResult.created} forms</p>
            {bulkResult.skipped?.length > 0 && <p style={{ color: "#92400E", fontSize: 13, marginTop: 6 }}>Skipped (already exist): {bulkResult.skipped.join(", ")}</p>}
            <div style={{ marginTop: 20, textAlign: "right" }}><Btn onClick={() => { setModal(null); setBulkResult(null); }}>Done</Btn></div>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!deleteTarget} title="Delete Form" message={`Delete form "${deleteTarget?.Title}"? All student feedback responses will also be deleted.`} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </PageShell>
  );
}
