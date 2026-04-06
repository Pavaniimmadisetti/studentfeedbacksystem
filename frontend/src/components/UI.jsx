// ── Shared reusable UI components ─────────────────────────────────────────────

// Page wrapper
export function PageShell({ title, subtitle, actions, children }) {
  return (
    <div style={ps.page}>
      <div style={ps.header}>
        <div>
          <h1 style={ps.title}>{title}</h1>
          {subtitle && <p style={ps.sub}>{subtitle}</p>}
        </div>
        {actions && <div style={ps.actions}>{actions}</div>}
      </div>
      {children}
    </div>
  );
}
const ps = {
  page: { padding: "32px 36px", background: "#0A0F1E", minHeight: "100vh", fontFamily: "'DM Sans','Segoe UI',sans-serif" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28, flexWrap: "wrap", gap: 16 },
  title: { color: "#F1F5F9", fontSize: 24, fontWeight: 700, margin: 0, letterSpacing: "-0.4px" },
  sub:   { color: "#475569", fontSize: 13, marginTop: 4 },
  actions: { display: "flex", gap: 10, flexWrap: "wrap" },
};

// Button
export function Btn({ children, onClick, variant = "primary", size = "md", disabled = false, type = "button" }) {
  const base = {
    display: "inline-flex", alignItems: "center", gap: 6, border: "none",
    borderRadius: 8, fontFamily: "inherit", fontWeight: 600, cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.5 : 1, transition: "opacity 0.15s",
    fontSize: size === "sm" ? 12 : 14,
    padding: size === "sm" ? "6px 12px" : "9px 18px",
  };
  const variants = {
    primary:  { background: "linear-gradient(135deg,#2563EB,#4F46E5)", color: "white", boxShadow: "0 2px 12px rgba(37,99,235,0.3)" },
    danger:   { background: "rgba(239,68,68,0.1)", color: "#F87171", border: "1px solid rgba(239,68,68,0.25)" },
    ghost:    { background: "rgba(255,255,255,0.05)", color: "#94A3B8", border: "1px solid rgba(255,255,255,0.08)" },
    success:  { background: "rgba(16,185,129,0.12)", color: "#34D399", border: "1px solid rgba(16,185,129,0.25)" },
    warning:  { background: "rgba(245,158,11,0.12)", color: "#FCD34D", border: "1px solid rgba(245,158,11,0.25)" },
  };
  return <button type={type} onClick={onClick} disabled={disabled} style={{ ...base, ...variants[variant] }}>{children}</button>;
}

// Modal
export function Modal({ open, onClose, title, children, width = 520 }) {
  if (!open) return null;
  return (
    <div style={mo.overlay} onClick={onClose}>
      <div style={{ ...mo.box, width }} onClick={e => e.stopPropagation()}>
        <div style={mo.header}>
          <span style={mo.title}>{title}</span>
          <button style={mo.close} onClick={onClose}>✕</button>
        </div>
        <div style={mo.body}>{children}</div>
      </div>
    </div>
  );
}
const mo = {
  overlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 },
  box: { background: "#0D1526", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, maxHeight: "90vh", overflow: "auto", boxShadow: "0 24px 64px rgba(0,0,0,0.6)" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 24px 16px", borderBottom: "1px solid rgba(255,255,255,0.06)" },
  title: { color: "#E2E8F0", fontWeight: 700, fontSize: 16 },
  close: { background: "none", border: "none", color: "#64748B", cursor: "pointer", fontSize: 16, padding: 4 },
  body: { padding: "20px 24px 24px" },
};

// Form field
export function Field({ label, children, hint }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={fi.label}>{label}</label>
      {children}
      {hint && <p style={fi.hint}>{hint}</p>}
    </div>
  );
}
const fi = {
  label: { display: "block", color: "#94A3B8", fontSize: 12, fontWeight: 600, marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.05em" },
  hint: { color: "#475569", fontSize: 11, marginTop: 4 },
};

// Base input style — used by Input, Select, SearchInput
const inp = {
  width: "100%",
  background: "#0D1829",
  border: "1px solid rgba(255,255,255,0.12)",
  borderRadius: 8,
  padding: "9px 12px",
  color: "#E2E8F0",
  fontSize: 14,
  outline: "none",
  boxSizing: "border-box",
  fontFamily: "inherit",
  transition: "border-color 0.15s, box-shadow 0.15s",
};

// Text input
export function Input({ style = {}, ...props }) {
  return (
    <input
      style={{ ...inp, ...style }}
      onFocus={e => {
        e.target.style.borderColor = "rgba(59,130,246,0.6)";
        e.target.style.boxShadow   = "0 0 0 3px rgba(59,130,246,0.15)";
      }}
      onBlur={e => {
        e.target.style.borderColor = "rgba(255,255,255,0.12)";
        e.target.style.boxShadow   = "none";
      }}
      {...props}
    />
  );
}

// Select — dark background, custom arrow, visible options
export function Select({ children, style = {}, ...props }) {
  const selectStyle = {
    ...inp,
    // Custom dropdown arrow — white chevron on dark background
    appearance: "none",
    WebkitAppearance: "none",
    MozAppearance: "none",
    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath d='M2 4l4 4 4-4' stroke='%2394A3B8' strokeWidth='1.5' fill='none' strokeLinecap='round' strokeLinejoin='round'/%3E%3C/svg%3E")`,
    backgroundRepeat: "no-repeat",
    backgroundPosition: "right 10px center",
    paddingRight: 32,
    cursor: "pointer",
    ...style,
  };

  return (
    <select
      style={selectStyle}
      onFocus={e => {
        e.target.style.borderColor = "rgba(59,130,246,0.6)";
        e.target.style.boxShadow   = "0 0 0 3px rgba(59,130,246,0.15)";
      }}
      onBlur={e => {
        e.target.style.borderColor = "rgba(255,255,255,0.12)";
        e.target.style.boxShadow   = "none";
      }}
      {...props}
    >
      {children}
    </select>
  );
}
// Badge
export function Badge({ children, color = "blue" }) {
  const colors = {
    blue:   { background: "rgba(59,130,246,0.15)",  color: "#60A5FA" },
    green:  { background: "rgba(16,185,129,0.15)",  color: "#34D399" },
    amber:  { background: "rgba(245,158,11,0.15)",  color: "#FCD34D" },
    red:    { background: "rgba(239,68,68,0.15)",   color: "#F87171" },
    violet: { background: "rgba(139,92,246,0.15)",  color: "#A78BFA" },
    gray:   { background: "rgba(100,116,139,0.15)", color: "#94A3B8" },
  };
  return <span style={{ ...bd, ...colors[color] }}>{children}</span>;
}
const bd = { display: "inline-block", borderRadius: 6, padding: "2px 8px", fontSize: 11, fontWeight: 600 };

// Data table
export function DataTable({ columns, rows, emptyMsg = "No records found" }) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={tb.table}>
        <thead>
          <tr>
            {columns.map((c, i) => <th key={i} style={{ ...tb.th, width: c.width }}>{c.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0
            ? <tr><td colSpan={columns.length} style={tb.empty}>{emptyMsg}</td></tr>
            : rows.map((row, i) => (
                <tr key={i} style={tb.tr}>
                  {columns.map((c, j) => <td key={j} style={tb.td}>{c.render ? c.render(row) : row[c.key]}</td>)}
                </tr>
              ))
          }
        </tbody>
      </table>
    </div>
  );
}
const tb = {
  table: { width: "100%", borderCollapse: "collapse", fontSize: 13 },
  th: { padding: "10px 14px", color: "#64748B", fontWeight: 600, textAlign: "left", borderBottom: "1px solid rgba(255,255,255,0.06)", whiteSpace: "nowrap", fontSize: 12 },
  td: { padding: "11px 14px", color: "#CBD5E1", borderBottom: "1px solid rgba(255,255,255,0.04)", verticalAlign: "middle" },
  tr: { transition: "background 0.1s" },
  empty: { padding: "48px 0", textAlign: "center", color: "#334155", fontSize: 14 },
};

// Panel wrapper
export function Panel({ children, style = {} }) {
  return <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "20px 22px", ...style }}>{children}</div>;
}

// Filter bar
export function FilterBar({ children }) {
  return <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap", alignItems: "center" }}>{children}</div>;
}

// Confirm dialog
export function ConfirmDialog({ open, onConfirm, onCancel, title, message, danger = true }) {
  if (!open) return null;
  return (
    <div style={mo.overlay}>
      <div style={{ ...mo.box, width: 400 }}>
        <div style={mo.header}>
          <span style={{ ...mo.title, color: danger ? "#F87171" : "#E2E8F0" }}>{title}</span>
        </div>
        <div style={mo.body}>
          <p style={{ color: "#94A3B8", fontSize: 14, marginBottom: 20 }}>{message}</p>
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <Btn variant="ghost" onClick={onCancel}>Cancel</Btn>
            <Btn variant={danger ? "danger" : "primary"} onClick={onConfirm}>{danger ? "Delete" : "Confirm"}</Btn>
          </div>
        </div>
      </div>
    </div>
  );
}

// Toast (simple inline)
export function Toast({ message, type = "success", onClose }) {
  if (!message) return null;
  const colors = { success: "#34D399", error: "#F87171", warning: "#FCD34D" };
  return (
    <div style={{ position: "fixed", bottom: 24, right: 24, zIndex: 2000, background: "#0D1526", border: `1px solid ${colors[type]}33`, borderLeft: `3px solid ${colors[type]}`, borderRadius: 10, padding: "12px 18px", color: colors[type], fontSize: 13, fontWeight: 600, maxWidth: 360, boxShadow: "0 8px 32px rgba(0,0,0,0.4)", display: "flex", alignItems: "center", gap: 10 }}>
      {message}
      <button onClick={onClose} style={{ background: "none", border: "none", color: colors[type], cursor: "pointer", marginLeft: "auto", fontSize: 14 }}>✕</button>
    </div>
  );
}

// Search input
export function SearchInput({ value, onChange, placeholder = "Search..." }) {
  return (
    <div style={{ position: "relative", minWidth: 220 }}>
      <svg style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", zIndex: 1 }} width="14" height="14" viewBox="0 0 16 16" fill="none">
        <circle cx="6.5" cy="6.5" r="5" stroke="#64748B" strokeWidth="1.5" />
        <path d="M10 10l3.5 3.5" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <input
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        style={{ ...inp, paddingLeft: 32 }}
        onFocus={e => {
          e.target.style.borderColor = "rgba(59,130,246,0.6)";
          e.target.style.boxShadow   = "0 0 0 3px rgba(59,130,246,0.15)";
        }}
        onBlur={e => {
          e.target.style.borderColor = "rgba(255,255,255,0.12)";
          e.target.style.boxShadow   = "none";
        }}
      />
    </div>
  );
}

// Stat mini card
export function MiniStat({ label, value, accent = "#3B82F6" }) {
  return (
    <div style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${accent}22`, borderRadius: 10, padding: "14px 18px", minWidth: 120 }}>
      <div style={{ color: accent, fontSize: 22, fontWeight: 700 }}>{value}</div>
      <div style={{ color: "#64748B", fontSize: 11, marginTop: 2 }}>{label}</div>
    </div>
  );
}

// Spinner
export function Spinner() {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 60 }}>
      <div style={{ width: 32, height: 32, border: "2px solid rgba(255,255,255,0.08)", borderTopColor: "#3B82F6", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
    </div>
  );
}
