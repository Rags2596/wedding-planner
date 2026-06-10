import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { daysUntil } from "../utils/format";
import { ROUTES } from "../routes";
import { useWedding } from "../hooks/useWedding";
import { useAuth } from "../hooks/useAuth";
import { cx } from "@/utils/cx";

export function TopNav() {
  const navigate = useNavigate();
  const { data } = useWedding();
  const { signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const { partnerA, partnerB, date } = data.couple;
  const days = daysUntil(date);
  const mark = partnerA ? partnerA[0] : "♡";

  return (
    <nav className="topnav">
      <div className="topnav-inner">
        <div
          className="brand"
          onClick={() => {
            navigate("/");
            setMenuOpen(false);
          }}
          style={{ cursor: "pointer" }}
        >
          <span className="brand-mark">{mark}</span>
          <span className="brand-names">
            {partnerA}
            <span className="brand-amp script">&amp;</span>
            {partnerB}
          </span>
        </div>

        <button
          type="button"
          className="nav-burger"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((o) => !o)}
        >
          {menuOpen ? "✕" : "☰"}
        </button>

        <div className={cx("nav-cluster", menuOpen && "open")}>
          <div className="nav-links">
            {ROUTES.map((r) => (
              <NavLink
                key={r.path}
                to={r.path}
                end={r.path === "/"}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}
              >
                {r.label}
              </NavLink>
            ))}
          </div>
          <div className="nav-end">
            <div className="countdown-pill">
              <span className="dot" />
              {days > 0 ? `${days} days to go` : days === 0 ? "Today!" : `${-days} days ago`}
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              title="Sign out"
              className="nav-signout"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
