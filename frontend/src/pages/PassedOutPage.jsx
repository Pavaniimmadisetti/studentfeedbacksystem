import { useState, useEffect } from "react";
import { passedOutApi } from "../api/index";
import { PageShell, Panel, DataTable, SearchInput, FilterBar, Toast, Spinner, Badge } from "../components/UI";

export default function PassedOutPage() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState("");
  const [toast, setToast]     = useState(null);

  function showToast(m, t = "success") { setToast({ message: m, type: t }); setTimeout(() => setToast(null), 4000); }

  async function load() {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      const { data } = await passedOutApi.list(params);
      setRecords(data);
    } catch { showToast("Failed to load passed out students", "error"); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [search]);

  const columns = [
    {
      label: "Registration No",
      render: r => (
        <span style={{ color: "#60A5FA", fontWeight: 600, fontFamily: "monospace" }}>
          {r.RegistrationNo}
        </span>
      ),
    },
    {
      label: "Name",
      render: r => (
        <span style={{ color: "#E2E8F0", fontWeight: 500 }}>{r.Name}</span>
      ),
    },
    {
      label: "Passed Out Year",
      render: r => (
        <Badge color="green">{r.PassedOutYear ?? "—"}</Badge>
      ),
    },
  ];

  return (
    <PageShell
      title="Passed Out Students"
      subtitle={`${records.length} students`}
    >
      <FilterBar>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by Registration No or Name…"
        />
      </FilterBar>

      <Panel>
        {loading
          ? <Spinner />
          : <DataTable
              columns={columns}
              rows={records}
              emptyMsg="No passed out students found."
            />
        }
      </Panel>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </PageShell>
  );
}