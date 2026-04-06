import { useState, useEffect } from "react";
import { facultyApi } from "../api/index";
import { PageShell, Btn, Modal, Field, Input, DataTable, FilterBar, SearchInput, ConfirmDialog, Toast, Spinner, Panel } from "../components/UI";

function FacultyForm({ initial = {}, onSave, onCancel, isEdit }) {
  const [form, setForm] = useState({ FacultyID: "", Name: "", Department: "", Designation: "", ...initial });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault(); setSaving(true);
    try { await onSave(form); } finally { setSaving(false); }
  }
  return (
    <form onSubmit={submit}>
      {!isEdit && (
        <Field label="Faculty ID"><Input required value={form.FacultyID} onChange={e => set("FacultyID", e.target.value)} placeholder="e.g. FAC001" /></Field>
      )}
      <Field label="Full Name"><Input required value={form.Name} onChange={e => set("Name", e.target.value)} placeholder="Dr. John Smith" /></Field>
      <Field label="Department"><Input required value={form.Department} onChange={e => set("Department", e.target.value)} placeholder="Computer Science" /></Field>
      <Field label="Designation"><Input value={form.Designation} onChange={e => set("Designation", e.target.value)} placeholder="Associate Professor" /></Field>
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
        <Btn variant="ghost" onClick={onCancel} type="button">Cancel</Btn>
        <Btn type="submit" disabled={saving}>{saving ? "Saving…" : isEdit ? "Update Faculty" : "Add Faculty"}</Btn>
      </div>
    </form>
  );
}

export default function FacultyPage() {
  const [faculty, setFaculty] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null);
  const [selected, setSelected] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);

  function showToast(message, type = "success") { setToast({ message, type }); setTimeout(() => setToast(null), 4000); }

  async function load() {
    setLoading(true);
    try { const { data } = await facultyApi.list(search ? { search } : {}); setFaculty(data); }
    catch { showToast("Failed to load faculty", "error"); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [search]);

  async function handleCreate(form) {
    try { await facultyApi.create(form); showToast("Faculty added"); setModal(null); load(); }
    catch (e) { showToast(e.response?.data?.detail || "Create failed", "error"); }
  }
  async function handleUpdate(form) {
    try { await facultyApi.update(selected.FacultyID, { Name: form.Name, Department: form.Department, Designation: form.Designation }); showToast("Faculty updated"); setModal(null); load(); }
    catch (e) { showToast(e.response?.data?.detail || "Update failed", "error"); }
  }
  async function handleDelete() {
    try { await facultyApi.delete(deleteTarget.FacultyID); showToast("Faculty deleted"); setDeleteTarget(null); load(); }
    catch (e) { showToast(e.response?.data?.detail || "Cannot delete: " + e.response?.data?.detail, "error"); setDeleteTarget(null); }
  }

  const columns = [
    { label: "Faculty ID", render: r => <span style={{ color: "#60A5FA", fontWeight: 600, fontFamily: "monospace" }}>{r.FacultyID}</span> },
    { label: "Name", render: r => <span style={{ color: "#E2E8F0", fontWeight: 500 }}>{r.Name}</span> },
    { label: "Department", key: "Department" },
    { label: "Designation", render: r => <span style={{ color: "#94A3B8" }}>{r.Designation || "—"}</span> },
    { label: "Actions", render: r => (
      <div style={{ display: "flex", gap: 6 }}>
        <Btn size="sm" variant="ghost" onClick={() => { setSelected(r); setModal("edit"); }}>Edit</Btn>
        <Btn size="sm" variant="danger" onClick={() => setDeleteTarget(r)}>Delete</Btn>
      </div>
    )},
  ];

  return (
    <PageShell title="Faculty" subtitle={`${faculty.length} faculty members`} actions={<Btn onClick={() => setModal("create")}>+ Add Faculty</Btn>}>
      <FilterBar>
        <SearchInput value={search} onChange={setSearch} placeholder="Search by name, ID, or department…" />
      </FilterBar>
      <Panel>{loading ? <Spinner /> : <DataTable columns={columns} rows={faculty} emptyMsg="No faculty found." />}</Panel>

      <Modal open={modal === "create"} onClose={() => setModal(null)} title="Add Faculty">
        <FacultyForm onSave={handleCreate} onCancel={() => setModal(null)} />
      </Modal>
      <Modal open={modal === "edit" && !!selected} onClose={() => setModal(null)} title="Edit Faculty">
        {selected && <FacultyForm initial={selected} onSave={handleUpdate} onCancel={() => setModal(null)} isEdit />}
      </Modal>
      <ConfirmDialog open={!!deleteTarget} title="Delete Faculty" message={`Delete ${deleteTarget?.Name}? If they have course assignments, deletion will fail.`} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </PageShell>
  );
}
