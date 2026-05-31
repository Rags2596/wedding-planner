import { NavLink, useNavigate } from "react-router-dom";
import { daysUntil } from "../utils/format";
import { ROUTES } from "../routes";
import { useWedding } from "../hooks/useWedding";
import { useAuth } from "../hooks/useAuth";

export function TopNav() {
  const navigate = useNavigate();
  const { data } = useWedding();
  const { signOut } = useAuth();

  const { partnerA, partnerB, date } = data.couple;
  const days = daysUntil(date);
  const mark = partnerA ? partnerA[0] : "♡";

  return (
    <nav className="topnav">
      <div className="topnav-inner">
        <div className="brand" onClick={() => navigate("/")} style={{ cursor: "pointer" }}>
          <span className="brand-mark">{mark}</span>
          <span className="brand-names">
            {partnerA}
            <span className="brand-amp script">&amp;</span>
            {partnerB}
          </span>
        </div>
        <div className="nav-links">
          {ROUTES.map((r) => (
            <NavLink
              key={r.path}
              to={r.path}
              end={r.path === "/"}
              className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}
            >
              {r.label}
            </NavLink>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div className="countdown-pill">
            <span className="dot" />
            {days > 0 ? `${days} days to go` : days === 0 ? "Today!" : `${-days} days ago`}
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            title="Sign out"
            style={{
              border: "none",
              background: "transparent",
              cursor: "pointer",
              color: "var(--ink-muted)",
              fontFamily: "var(--sans)",
              fontSize: 13,
            }}
          >
            Sign out
          </button>
        </div>
      </div>
    </nav>
  );
}
