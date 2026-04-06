import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const NAV_ITEMS = [
  { to: "/student", label: "Dashboard", icon: GridIcon, end: true },
  { to: "/student/forms", label: "My Forms", icon: FileTextIcon },
  { to: "/student/change-password", label: "Change Password", icon: LockIcon },
];

export default function StudentLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div style={styles.root}>
      <aside style={styles.sidebar}>
        <div style={styles.brand}>
          <div style={styles.logoBox}>
            <svg width="28" height="28" viewBox="0 0 36 36" fill="none">
              <rect width="36" height="36" rx="10" fill="#059669" />
              <path d="M18 8L28 13V23L18 28L8 23V13L18 8Z" fill="white" fillOpacity="0.9" />
              <path d="M18 14L23 17V23L18 26L13 23V17L18 14Z" fill="#059669" />
            </svg>
          </div>
          <span style={styles.brandName}>BEC Portal</span>
        </div>

        <nav style={styles.nav}>
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              style={({ isActive }) => ({
                ...styles.navItem,
                background: isActive ? "rgba(5,150,105,0.15)" : "transparent",
                color: isActive ? "#34D399" : "#94A3B8",
                borderLeft: isActive ? "2px solid #10B981" : "2px solid transparent",
              })}
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div style={styles.sidebarFooter}>
          <div style={styles.userInfo}>
            <div style={{ ...styles.avatar, background: "linear-gradient(135deg,#059669,#0D9488)" }}>
              {user?.name?.[0]?.toUpperCase() || "S"}
            </div>
            <div>
              <div style={styles.userName}>{user?.name || "Student"}</div>
              <div style={styles.userRole}>{user?.user_id}</div>
            </div>
          </div>
          <button style={styles.logoutBtn} onClick={handleLogout}>
            <LogoutIcon size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <main style={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}

const styles = {
  root: {
    display: "flex",
    minHeight: "100vh",
    background: "#030D0A",
    fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
  },
  sidebar: {
    width: 240,
    background: "#071A12",
    borderRight: "1px solid rgba(255,255,255,0.05)",
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    position: "sticky",
    top: 0,
    height: "100vh",
  },
  brand: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "20px 16px",
    borderBottom: "1px solid rgba(255,255,255,0.05)",
  },
  logoBox: { flexShrink: 0 },
  brandName: { color: "#E2E8F0", fontWeight: 700, fontSize: 15 },
  nav: { flex: 1, padding: "12px 8px", display: "flex", flexDirection: "column", gap: 2 },
  navItem: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "9px 12px",
    borderRadius: 8,
    textDecoration: "none",
    fontSize: 13.5,
    fontWeight: 500,
    transition: "background 0.15s, color 0.15s",
  },
  sidebarFooter: {
    padding: "12px 8px",
    borderTop: "1px solid rgba(255,255,255,0.05)",
    display: "flex",
    flexDirection: "column",
    gap: 8,
  },
  userInfo: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "8px 10px",
  },
  avatar: {
    width: 32, height: 32, borderRadius: "50%",
    color: "white", display: "flex", alignItems: "center",
    justifyContent: "center", fontWeight: 700, fontSize: 13, flexShrink: 0,
  },
  userName: { color: "#E2E8F0", fontSize: 13, fontWeight: 600 },
  userRole: { color: "#475569", fontSize: 11 },
  logoutBtn: {
    display: "flex", alignItems: "center", gap: 8, padding: "9px 12px",
    background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.15)",
    borderRadius: 8, color: "#F87171", cursor: "pointer", fontSize: 13,
    fontWeight: 500, width: "100%",
  },
  main: { flex: 1, overflowY: "auto", minHeight: "100vh" },
};

function GridIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <rect x="1" y="1" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <rect x="9" y="1" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <rect x="1" y="9" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <rect x="9" y="9" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}
function FileTextIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <path d="M9 1H3a1 1 0 00-1 1v12a1 1 0 001 1h10a1 1 0 001-1V6L9 1z" stroke="currentColor" strokeWidth="1.4" />
      <path d="M9 1v5h5M5 9h6M5 12h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
function LockIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <rect x="2" y="7" width="12" height="8" rx="2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M5 7V5a3 3 0 016 0v2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="8" cy="11" r="1" fill="currentColor" />
    </svg>
  );
}
function LogoutIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <path d="M6 2H3a1 1 0 00-1 1v10a1 1 0 001 1h3M10 11l3-3-3-3M13 8H6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
