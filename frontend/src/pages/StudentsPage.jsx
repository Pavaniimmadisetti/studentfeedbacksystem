import { useState, useEffect, useRef } from "react";
import { studentsApi } from "../api/index";
import { PageShell, Btn, Modal, Field, Input, Select, DataTable, Badge, FilterBar, SearchInput, ConfirmDialog, Toast, Spinner, Panel, MiniStat } from "../components/UI";

const SEMESTERS = [1,2,3,4,5,6,7,8];
const CUR_YEAR = new Date().getFullYear();

function StudentForm({ initial = {}, onSave, onCancel, isEdit }) {
  const [form, setForm] = useState({
    RegistrationNo: "", Name: "", DateOfBirth: "", AcademicYear: CUR_YEAR, Semester: 1, Section: "A", ...initial
  });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try { await onSave(form); } finally { setSaving(false); }
  }

  return (
    <form onSubmit={submit}>
      {!isEdit && (
        <Field label="Registration No">
          <Input required value={form.RegistrationNo} onChange={e => set("RegistrationNo", e.target.value)} placeholder="e.g. 22BCE001" />
        </Field>
      )}
      <Field label="Full Name">
        <Input required value={form.Name} onChange={e => set("Name", e.target.value)} placeholder="Student full name" />
      </Field>
      <Field label="Date of Birth">
        <Input required type="date" value={form.DateOfBirth} onChange={e => set("DateOfBirth", e.target.value)} />
      </Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Field label="Academic Year">
          <Input required type="number" value={form.AcademicYear} onChange={e => set("AcademicYear", +e.target.value)} />
        </Field>
        <Field label="Semester">
          <Select value={form.Semester} onChange={e => set("Semester", +e.target.value)}>
            {SEMESTERS.map(s => <option key={s} value={s}>Semester {s}</option>)}
          </Select>
        </Field>
      </div>
      <Field label="Section" hint={isEdit ? "Changing section will reassign courses automatically" : ""}>
        <Input required value={form.Section} onChange={e => set("Section", e.target.value.toUpperCase())} placeholder="A" maxLength={5} />
      </Field>
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
        <Btn variant="ghost" onClick={onCancel} type="button">Cancel</Btn>
        <Btn type="submit" disabled={saving}>{saving ? "Saving…" : isEdit ? "Update Student" : "Create Student"}</Btn>
      </div>
    </form>
  );
}

export default function StudentsPage() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ semester: "", section: "", search: "" });
  const [modal, setModal] = useState(null); // "create"|"edit"|"bulk"
  const [selected, setSelected] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);
  const [bulkFile, setBulkFile] = useState(null);
  const [bulkYear, setBulkYear] = useState(CUR_YEAR);
  const [bulkResult, setBulkResult] = useState(null);
  const [bulkLoading, setBulkLoading] = useState(false);
  const fileRef = useRef();

  function showToast(message, type = "success") {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }

  async function load() {
    setLoading(true);
    try {
      const params = {};
      if (filters.semester) params.semester = filters.semester;
      if (filters.section) params.section = filters.section;
      if (filters.search) params.search = filters.search;
      const { data } = await studentsApi.list(params);
      setStudents(data);
    } catch { showToast("Failed to load students", "error"); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [filters]);

  async function handleCreate(form) {
    try {
      await studentsApi.create(form);
      showToast("Student created successfully");
      setModal(null); load();
    } catch (e) { showToast(e.response?.data?.detail || "Create failed", "error"); }
  }

  async function handleUpdate(form) {
    try {
      const { data } = await studentsApi.update(selected.RegistrationNo, form);
      showToast(data.elective_warning ? "Updated! Note: elective courses must be manually reassigned." : "Student updated");
      setModal(null); load();
    } catch (e) { showToast(e.response?.data?.detail || "Update failed", "error"); }
  }

  async function handleDelete() {
    try {
      await studentsApi.delete(deleteTarget.RegistrationNo);
      showToast("Student deleted");
      setDeleteTarget(null); load();
    } catch (e) { showToast(e.response?.data?.detail || "Delete failed", "error"); }
  }

  async function handleBulk() {
    if (!bulkFile) return;
    setBulkLoading(true);
    try {
      const { data } = await studentsApi.bulkUpload(bulkFile, bulkYear);
      setBulkResult(data); load();
    } catch (e) { showToast(e.response?.data?.detail || "Upload failed", "error"); }
    finally { setBulkLoading(false); }
  }

  const columns = [
    { label: "Reg No", key: "RegistrationNo", render: r => <span style={{ color: "#60A5FA", fontWeight: 600, fontFamily: "monospace" }}>{r.RegistrationNo}</span> },
    { label: "Name", key: "Name", render: r => <span style={{ color: "#E2E8F0", fontWeight: 500 }}>{r.Name}</span> },
    { label: "DOB", key: "DateOfBirth" },
    { label: "Sem", render: r => <Badge color="blue">Sem {r.Semester}</Badge> },
    { label: "Section", render: r => <Badge color="green">{r.Section}</Badge> },
    { label: "Year", key: "AcademicYear" },
    { label: "Actions", render: r => (
      <div style={{ display: "flex", gap: 6 }}>
        <Btn size="sm" variant="ghost" onClick={() => { setSelected(r); setModal("edit"); }}>Edit</Btn>
        <Btn size="sm" variant="danger" onClick={() => setDeleteTarget(r)}>Delete</Btn>
      </div>
    )},
  ];

  return (
    <PageShell
      title="Students"
      subtitle={`${students.length} students found`}
      actions={<>
        <Btn variant="ghost" onClick={() => setModal("bulk")}>⬆ Bulk Upload</Btn>
        <Btn onClick={() => setModal("create")}>+ Add Student</Btn>
      </>}
    >
      <FilterBar>
        <SearchInput value={filters.search} onChange={v => setFilters(p => ({ ...p, search: v }))} placeholder="Search by name or reg no…" />
        <Select value={filters.semester} onChange={e => setFilters(p => ({ ...p, semester: e.target.value }))} style={{ width: 150 }}>
          <option value="">All Semesters</option>
          {SEMESTERS.map(s => <option key={s} value={s}>Semester {s}</option>)}
        </Select>
        <Select value={filters.section} onChange={e => setFilters(p => ({ ...p, section: e.target.value }))} style={{ width: 130 }}>
          <option value="">All Sections</option>
          {"ABCDEFGHIJ".split("").map(s => <option key={s} value={s}>{s}</option>)}
        </Select>
        <Btn variant="ghost" size="sm" onClick={() => setFilters({ semester: "", section: "", search: "" })}>Clear</Btn>
      </FilterBar>

      <Panel>
        {loading ? <Spinner /> : <DataTable columns={columns} rows={students} emptyMsg="No students found. Try adjusting filters." />}
      </Panel>

      {/* Create */}
      <Modal open={modal === "create"} onClose={() => setModal(null)} title="Add New Student">
        <StudentForm onSave={handleCreate} onCancel={() => setModal(null)} />
      </Modal>

      {/* Edit */}
      <Modal open={modal === "edit" && !!selected} onClose={() => setModal(null)} title="Edit Student">
        {selected && (
          <StudentForm initial={selected} onSave={handleUpdate} onCancel={() => setModal(null)} isEdit />
        )}
      </Modal>

      {/* Bulk Upload */}
      <Modal open={modal === "bulk"} onClose={() => { setModal(null); setBulkResult(null); setBulkFile(null); }} title="Bulk Upload Students" width={560}>
        {!bulkResult ? (
          <div>
            <p style={{ color: "#94A3B8", fontSize: 13, marginBottom: 16 }}>
              Upload a CSV or Excel file. Required columns: <code style={{ color: "#60A5FA" }}>RegistrationNo, Name, DateOfBirth, Semester, Section</code>
            </p>
            <Field label="Academic Year">
              <Input type="number" value={bulkYear} onChange={e => setBulkYear(+e.target.value)} />
            </Field>
            <div
              style={{ border: "2px dashed rgba(255,255,255,0.12)", borderRadius: 10, padding: "28px 20px", textAlign: "center", cursor: "pointer", marginBottom: 16 }}
              onClick={() => fileRef.current.click()}
            >
              <div style={{ color: "#64748B", fontSize: 14 }}>
                {bulkFile ? <span style={{ color: "#34D399" }}>✓ {bulkFile.name}</span> : "Click to select CSV or Excel file"}
              </div>
              <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" style={{ display: "none" }} onChange={e => setBulkFile(e.target.files[0])} />
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <Btn variant="ghost" onClick={() => setModal(null)}>Cancel</Btn>
              <Btn onClick={handleBulk} disabled={!bulkFile || bulkLoading}>{bulkLoading ? "Uploading…" : "Upload"}</Btn>
            </div>
          </div>
        ) : (
          <div>
            <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
              <MiniStat label="Created" value={bulkResult.created} accent="#34D399" />
              <MiniStat label="Skipped" value={bulkResult.skipped?.length || 0} accent="#FCD34D" />
              <MiniStat label="Errors" value={bulkResult.errors?.length || 0} accent="#F87171" />
            </div>
            {bulkResult.skipped?.length > 0 && (
              <p style={{ color: "#FCD34D", fontSize: 12, marginBottom: 8 }}>Skipped (already exist): {bulkResult.skipped.join(", ")}</p>
            )}
            {bulkResult.errors?.length > 0 && (
              <div style={{ color: "#F87171", fontSize: 12 }}>
                Errors: {bulkResult.errors.map(e => `${e.reg_no}: ${e.error}`).join(" | ")}
              </div>
            )}
            <div style={{ marginTop: 20, textAlign: "right" }}>
              <Btn onClick={() => { setModal(null); setBulkResult(null); setBulkFile(null); }}>Done</Btn>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Student"
        message={`Delete ${deleteTarget?.Name} (${deleteTarget?.RegistrationNo})? All their courses and login will also be removed. This cannot be undone.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </PageShell>
  );
}
