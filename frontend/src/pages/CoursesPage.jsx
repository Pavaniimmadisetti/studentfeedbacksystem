import { useState, useEffect } from "react";
import { coursesApi } from "../api/index";
import { PageShell, Btn, Modal, Field, Input, Select, DataTable, Badge, FilterBar, SearchInput, ConfirmDialog, Toast, Spinner, Panel } from "../components/UI";

function CourseForm({ initial = {}, onSave, onCancel, isEdit }) {
  const [form, setForm] = useState({ CourseID: "", CourseName: "", ShortName: "", Credits: 3, CourseType: "Core", ...initial });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const [saving, setSaving] = useState(false);
  async function submit(e) { e.preventDefault(); setSaving(true); try { await onSave(form); } finally { setSaving(false); } }

  return (
    <form onSubmit={submit}>
      {!isEdit && <Field label="Course ID"><Input required value={form.CourseID} onChange={e => set("CourseID", e.target.value)} placeholder="e.g. CS301" /></Field>}
      <Field label="Course Name"><Input required value={form.CourseName} onChange={e => set("CourseName", e.target.value)} placeholder="Data Structures and Algorithms" /></Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Field label="Short Name"><Input required value={form.ShortName} onChange={e => set("ShortName", e.target.value)} placeholder="DS&A" /></Field>
        <Field label="Credits"><Input required type="number" min="1" max="10" value={form.Credits} onChange={e => set("Credits", +e.target.value)} /></Field>
      </div>
      <Field label="Course Type">
        <Select value={form.CourseType} onChange={e => set("CourseType", e.target.value)}>
          <option value="Core">Core</option>
          <option value="Elective">Elective</option>
        </Select>
      </Field>
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
        <Btn variant="ghost" onClick={onCancel} type="button">Cancel</Btn>
        <Btn type="submit" disabled={saving}>{saving ? "Saving…" : isEdit ? "Update Course" : "Create Course"}</Btn>
      </div>
    </form>
  );
}

export default function CoursesPage() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: "", course_type: "" });
  const [modal, setModal] = useState(null);
  const [selected, setSelected] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);

  function showToast(m, t = "success") { setToast({ message: m, type: t }); setTimeout(() => setToast(null), 4000); }

  async function load() {
    setLoading(true);
    try { const { data } = await coursesApi.list(filters); setCourses(data); }
    catch { showToast("Failed to load courses", "error"); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [filters]);

  async function handleCreate(form) {
    try { await coursesApi.create(form); showToast("Course created"); setModal(null); load(); }
    catch (e) { showToast(e.response?.data?.detail || "Create failed", "error"); }
  }
  async function handleUpdate(form) {
    try { await coursesApi.update(selected.CourseID, { CourseName: form.CourseName, ShortName: form.ShortName, Credits: form.Credits, CourseType: form.CourseType }); showToast("Course updated"); setModal(null); load(); }
    catch (e) { showToast(e.response?.data?.detail || "Update failed", "error"); }
  }
  async function handleDelete() {
    try { await coursesApi.delete(deleteTarget.CourseID); showToast("Course deleted"); setDeleteTarget(null); load(); }
    catch (e) { showToast(e.response?.data?.detail || "Cannot delete", "error"); setDeleteTarget(null); }
  }

  const columns = [
    { label: "Course ID", render: r => <span style={{ color: "#60A5FA", fontFamily: "monospace", fontWeight: 600 }}>{r.CourseID}</span> },
    { label: "Course Name", render: r => <span style={{ color: "#E2E8F0", fontWeight: 500 }}>{r.CourseName}</span> },
    { label: "Short", key: "ShortName" },
    { label: "Credits", render: r => <Badge color="violet">{r.Credits} cr</Badge> },
    { label: "Type", render: r => <Badge color={r.CourseType === "Core" ? "blue" : "amber"}>{r.CourseType}</Badge> },
    { label: "Actions", render: r => (
      <div style={{ display: "flex", gap: 6 }}>
        <Btn size="sm" variant="ghost" onClick={() => { setSelected(r); setModal("edit"); }}>Edit</Btn>
        <Btn size="sm" variant="danger" onClick={() => setDeleteTarget(r)}>Delete</Btn>
      </div>
    )},
  ];

  return (
    <PageShell title="Courses" subtitle={`${courses.length} courses`} actions={<Btn onClick={() => setModal("create")}>+ Add Course</Btn>}>
      <FilterBar>
        <SearchInput value={filters.search} onChange={v => setFilters(p => ({ ...p, search: v }))} placeholder="Search courses…" />
        <Select value={filters.course_type} onChange={e => setFilters(p => ({ ...p, course_type: e.target.value }))} style={{ width: 140 }}>
          <option value="">All Types</option>
          <option value="Core">Core</option>
          <option value="Elective">Elective</option>
        </Select>
      </FilterBar>
      <Panel>{loading ? <Spinner /> : <DataTable columns={columns} rows={courses} emptyMsg="No courses found." />}</Panel>
      <Modal open={modal === "create"} onClose={() => setModal(null)} title="Add Course"><CourseForm onSave={handleCreate} onCancel={() => setModal(null)} /></Modal>
      <Modal open={modal === "edit" && !!selected} onClose={() => setModal(null)} title="Edit Course">{selected && <CourseForm initial={selected} onSave={handleUpdate} onCancel={() => setModal(null)} isEdit />}</Modal>
      <ConfirmDialog open={!!deleteTarget} title="Delete Course" message={`Delete "${deleteTarget?.CourseName}"? This will fail if the course is in use.`} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </PageShell>
  );
}
