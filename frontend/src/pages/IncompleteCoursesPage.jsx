import { useState, useEffect } from "react";
import { incompleteCoursesApi } from "../api/index";
import { PageShell, Panel, DataTable, SearchInput, FilterBar, Select, Btn, Toast, Spinner, Badge } from "../components/UI";

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

export default function IncompleteCoursesPage() {
  const [records, setRecords]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [filters, setFilters]   = useState({ semester: "", section: "", search: "" });
  const [toast, setToast]       = useState(null);

  function showToast(m, t = "success") { setToast({ message: m, type: t }); setTimeout(() => setToast(null), 4000); }

  async function load() {
    setLoading(true);
    try {
      const params = {};
      if (filters.semester) params.semester = filters.semester;
      if (filters.section)  params.section  = filters.section;
      if (filters.search)   params.search   = filters.search;
      const { data } = await incompleteCoursesApi.list(params);
      setRecords(data);
    } catch { showToast("Failed to load incomplete courses", "error"); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [filters]);

  const columns = [
    {
      label: "Student ID",
      render: r => (
        <span style={{ color: "#60A5FA", fontWeight: 600, fontFamily: "monospace" }}>
          {r.StudentID}
        </span>
      ),
    },
    {
      label: "Course",
      render: r => (
        <div>
          <div style={{ color: "#E2E8F0", fontWeight: 500 }}>{r.CourseName}</div>
          <div style={{ color: "#475569", fontSize: 11 }}>{r.CourseID}</div>
        </div>
      ),
    },
    {
      label: "Sem",
      render: r => <Badge color="blue">Sem {r.Semester}</Badge>,
    },
    {
      label: "Section",
      render: r => <Badge color="green">{r.Section}</Badge>,
    },
    {
      label: "Academic Year",
      key: "AcademicYear",
    },
    {
      label: "Reason",
      render: r => (
        <Badge color="red">{r.Reason}</Badge>
      ),
    },
  ];

  return (
    <PageShell
      title="Incomplete Courses"
      subtitle={`${records.length} incomplete course records`}
    >
      <FilterBar>
        <SearchInput
          value={filters.search}
          onChange={v => setFilters(p => ({ ...p, search: v }))}
          placeholder="Search by Student ID…"
        />
        <Select
          value={filters.semester}
          onChange={e => setFilters(p => ({ ...p, semester: e.target.value }))}
          style={{ width: 150 }}
        >
          <option value="">All Semesters</option>
          {SEMESTERS.map(s => <option key={s} value={s}>Semester {s}</option>)}
        </Select>
        <Select
          value={filters.section}
          onChange={e => setFilters(p => ({ ...p, section: e.target.value }))}
          style={{ width: 130 }}
        >
          <option value="">All Sections</option>
          {"ABCDEFGHIJ".split("").map(s => <option key={s} value={s}>{s}</option>)}
        </Select>
        <Btn
          variant="ghost"
          size="sm"
          onClick={() => setFilters({ semester: "", section: "", search: "" })}
        >
          Clear
        </Btn>
      </FilterBar>

      <Panel>
        {loading
          ? <Spinner />
          : <DataTable
              columns={columns}
              rows={records}
              emptyMsg="No incomplete course records found."
            />
        }
      </Panel>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </PageShell>
  );
}