import type { MouseEvent, ReactNode } from "react";

interface StatCardProps {
  eyebrow: ReactNode;
  main: ReactNode;
  sub?: ReactNode;
  progressPct?: number;
  progressClass?: string;
  onClick?: () => void;
  children?: ReactNode;
}

export function StatCard({
  eyebrow,
  main,
  sub,
  progressPct,
  progressClass,
  onClick,
  children,
}: StatCardProps) {
  const hover = (e: MouseEvent<HTMLDivElement>) => {
    if (onClick) e.currentTarget.style.transform = "translateY(-2px)";
  };
  const out = (e: MouseEvent<HTMLDivElement>) => {
    if (onClick) e.currentTarget.style.transform = "translateY(0)";
  };
  return (
    <div
      className="card"
      style={{ cursor: onClick ? "pointer" : "default", transition: "transform 0.15s" }}
      onClick={onClick}
      onMouseEnter={hover}
      onMouseLeave={out}
    >
      <div className="eyebrow" style={{ marginBottom: 10 }}>{eyebrow}</div>
      <div style={{ fontFamily: "var(--serif)", fontSize: 34, fontStyle: "italic", lineHeight: 1 }}>
        {main}
      </div>
      {sub != null && (
        <div style={{ color: "var(--ink-muted)", fontSize: 13, marginTop: 6 }}>{sub}</div>
      )}
      {progressPct != null && (
        <div className="progress" style={{ marginTop: 12 }}>
          <div
            className={"progress-fill " + (progressClass ?? "")}
            style={{ width: progressPct + "%" }}
          />
        </div>
      )}
      {children}
    </div>
  );
}

interface StatMiniProps {
  label: ReactNode;
  val: ReactNode;
  highlight?: boolean;
}

export function StatMini({ label, val, highlight }: StatMiniProps) {
  return (
    <div className="card">
      <div className="eyebrow">{label}</div>
      <div
        style={{
          fontFamily: "var(--serif)",
          fontSize: 28,
          fontStyle: "italic",
          color: highlight ? "var(--warn)" : "var(--ink)",
        }}
      >
        {val}
      </div>
    </div>
  );
}

interface StatMini2Props {
  eyebrow: ReactNode;
  val: ReactNode;
  sub?: ReactNode;
}

export function StatMini2({ eyebrow, val, sub }: StatMini2Props) {
  return (
    <div className="card">
      <div className="eyebrow" style={{ marginBottom: 8 }}>{eyebrow}</div>
      <div style={{ fontFamily: "var(--serif)", fontSize: 28, fontStyle: "italic" }}>{val}</div>
      {sub != null && (
        <div style={{ color: "var(--ink-muted)", fontSize: 12.5, marginTop: 4 }}>{sub}</div>
      )}
    </div>
  );
}
