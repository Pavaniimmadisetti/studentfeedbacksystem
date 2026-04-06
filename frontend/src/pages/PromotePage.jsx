import { useState, useEffect } from "react";
import { promoteApi } from "../api/index";
import { PageShell, Btn, Select, Panel, Toast, Spinner, Badge, MiniStat } from "../components/UI";

const SEMESTERS = [1,2,3,4,5,6,7,8];

export default function PromotePage() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ semester: 1, section: "A" });
  const [selected, setSelected] = useState(new Set());
  const [promoting, setPromoting] = useState(false);
  const [result, setResult] = useState(null);
  const [toast, setToast] = useState(null);

  function showToast(m, t = "success") { setToast({ message: m, type: t }); setTimeout(() => setToast(null), 4000); }

  async function load() {
    setLoading(true); setSelected(new Set()); setResult(null);
    try { const { data } = await promoteApi.getStudents({ semester: filters.semester, section: filters.section }); setStudents(data); }
    catch { showToast("Failed to load", "error"); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [filters]);

  function toggleAll() {
    if (selected.size === students.length) setSelected(new Set());
    else setSelected(new Set(students.map(s => s.RegistrationNo)));
  }

  function toggleOne(reg) {
    const s = new Set(selected);
    s.has(reg) ? s.delete(reg) : s.add(reg);
    setSelected(s);
  }

  async function handlePromote() {
    if (!selected.size) return;
    setPromoting(true);
    try {
      const { data } = await promoteApi.execute([...selected], { semester: filters.semester, section: filters.section });
      setResult(data);
      showToast(`Promoted ${data.promoted}, Passed out ${data.passed_out}`);
      load();
    } catch (e) { showToast(e.response?.data?.detail || "Promotion failed", "error"); }
    finally { setPromoting(false); }
  }

  const isSem8 = filters.semester === 8;

  return (
    <PageShell
      title="Promote Students"
      subtitle="Select students to promote to next semester"
      actions={
        <Btn onClick={handlePromote} disabled={!selected.size || promoting} variant={isSem8 ? "warning" : "primary"}>
          {promoting ? "Promoting…" : isSem8 ? `Graduate ${selected.size} Students` : `Promote ${selected.size} to Sem ${filters.semester + 1}`}
        </Btn>
      }
    >
      {/* Filters */}
      <div style={{ display: "flex", gap: 12, marginBottom: 24, flexWrap: "wrap", alignItems: "center" }}>
        <Select value={filters.semester} onChange={e => setFilters(p => ({ ...p, semester: +e.target.value }))} style={{ width: 150 }}>
          {SEMESTERS.map(s => <option key={s} value={s}>Semester {s}</option>)}
        </Select>
        <Select value={filters.section} onChange={e => setFilters(p => ({ ...p, section: e.target.value }))} style={{ width: 130 }}>
          {"ABCDEFGHIJ".split("").map(s => <option key={s} value={s}>Section {s}</option>)}
        </Select>
        <div style={{ display: "flex", gap: 10 }}>
          <MiniStat label="Total" value={students.length} />
          <MiniStat label="Selected" value={selected.size} accent="#F59E0B" />
        </div>
      </div>

      {isSem8 && (
        <div style={{ background: "rgba(244,63,94,0.08)", border: "1px solid rgba(244,63,94,0.2)", borderRadius: 10, padding: "12px 16px", marginBottom: 20, color: "#FB7185", fontSize: 13 }}>
          ⚠️ <b>Semester 8:</b> Selected students will be <b>graduated</b> — moved to PassedOut and removed from the system.
        </div>
      )}

      <Panel>
        {loading ? <Spinner /> : (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16, paddingBottom: 12, borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
              <input type="checkbox" checked={selected.size === students.length && students.length > 0} onChange={toggleAll} style={{ width: 16, height: 16, cursor: "pointer" }} />
              <span style={{ color: "#64748B", fontSize: 13 }}>Select All ({students.length})</span>
            </div>
            {students.length === 0 ? (
              <div style={{ textAlign: "center", color: "#334155", padding: 40 }}>No students in Semester {filters.semester}, Section {filters.section}</div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 10 }}>
                {students.map(s => {
                  const isSelected = selected.has(s.RegistrationNo);
                  return (
                    <div
                      key={s.RegistrationNo}
                      onClick={() => toggleOne(s.RegistrationNo)}
                      style={{
                        display: "flex", alignItems: "center", gap: 12, padding: "12px 14px",
                        background: isSelected ? "rgba(37,99,235,0.12)" : "rgba(255,255,255,0.025)",
                        border: `1px solid ${isSelected ? "rgba(59,130,246,0.4)" : "rgba(255,255,255,0.06)"}`,
                        borderRadius: 10, cursor: "pointer", transition: "all 0.15s",
                      }}
                    >
                      <input type="checkbox" checked={isSelected} readOnly style={{ width: 15, height: 15 }} />
                      <div style={{ width: 34, height: 34, borderRadius: "50%", background: isSelected ? "linear-gradient(135deg,#2563EB,#4F46E5)" : "#1E293B", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 13, flexShrink: 0 }}>
                        {s.Name[0].toUpperCase()}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ color: "#E2E8F0", fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.Name}</div>
                        <div style={{ color: "#475569", fontSize: 11 }}>{s.RegistrationNo}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </Panel>

      {result && (
        <div style={{ marginTop: 20, background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)", borderRadius: 12, padding: "16px 20px" }}>
          <div style={{ color: "#34D399", fontWeight: 700, marginBottom: 8 }}>Promotion Complete</div>
          <div style={{ color: "#94A3B8", fontSize: 13 }}>Promoted: {result.promoted} students | Graduated: {result.passed_out} students</div>
        </div>
      )}

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </PageShell>
  );
}
