import { useNavigate } from "react-router-dom";
import { useWedding } from "../hooks/useWedding";
import { daysUntil, formatDate, formatMoney } from "../utils/format";
import { StatCard } from "../components/StatCards";

export function OverviewPage() {
  const { data } = useWedding();
  const navigate = useNavigate();

  const { partnerA, partnerB } = data.couple;
  const days = daysUntil(data.couple.date);

  const budgetCommitted = data.budget.reduce(
    (s, b) => s + Math.max(b.actual || 0, b.paid || 0),
    0,
  );
  const budgetPct = Math.min(100, (budgetCommitted / data.budgetTotal) * 100);

  const rsvpYes = data.guests.filter((g) => g.rsvp === "yes").length;
  const rsvpNo = data.guests.filter((g) => g.rsvp === "no").length;
  const rsvpPending = data.guests.filter((g) => g.rsvp === "pending" || g.rsvp === "maybe").length;
  const plusOnes = data.guests.filter((g) => g.rsvp === "yes" && g.plusOne).length;
  const totalConfirmed = rsvpYes + plusOnes;

  const todosDone = data.todos.filter((t) => t.done).length;
  const todosPct =
    data.todos.length > 0 ? Math.round((todosDone / data.todos.length) * 100) : 0;
  const upcoming = data.todos.filter((t) => !t.done).slice(0, 5);

  const vendorsBooked = data.vendors.filter(
    (v) => v.status === "booked" || v.status === "delivered",
  ).length;
  const seatedCount = data.guests.filter((g) => g.table).length;

  const paidVendors = data.budget.filter(
    (b) => b.paid > 0 && (b.status === "paid" || b.status === "deposit-paid"),
  );
  const latestPaid = paidVendors[paidVendors.length - 1];
  const latestSong = data.playlist[data.playlist.length - 1];
  const latestPin = data.inspiration[data.inspiration.length - 1];
  const latestBookedVendor = data.vendors.find(
    (v) => v.status === "booked" || v.status === "delivered",
  );

  const activity: { icon: string; text: string }[] = [];
  if (latestPaid) {
    activity.push({
      icon: "💳",
      text: `Payment logged for ${latestPaid.vendor || latestPaid.category} (${formatMoney(latestPaid.paid)})`,
    });
  }
  if (latestBookedVendor) {
    activity.push({
      icon: "📸",
      text: `${latestBookedVendor.name} ${latestBookedVendor.status === "delivered" ? "delivered" : "booked"} · ${latestBookedVendor.role}`,
    });
  }
  if (rsvpYes > 0) {
    activity.push({ icon: "💌", text: `${rsvpYes} guest${rsvpYes === 1 ? " has" : "s have"} RSVP'd yes` });
  }
  if (latestPin) {
    activity.push({
      icon: "🎨",
      text: `Pinned inspiration${latestPin.tag ? ` · ${latestPin.tag}` : ""}${latestPin.note ? ` — ${latestPin.note}` : ""}`,
    });
  }
  if (latestSong) {
    activity.push({
      icon: "🎵",
      text: `Added "${latestSong.title}"${latestSong.artist ? ` by ${latestSong.artist}` : ""}${latestSong.moment ? ` for ${latestSong.moment}` : ""}`,
    });
  }

  const phaseLabels = ["12+ months", "9–12 months", "6–9 months", "3–6 months", "1–3 months", "2–4 weeks", "Week of"];
  const phases = phaseLabels
    .map((label) => {
      const items = data.todos.filter((t) => t.bucket === label);
      const done = items.filter((t) => t.done).length;
      const pct = items.length > 0 ? Math.round((done / items.length) * 100) : 0;
      return { label, pct, total: items.length };
    })
    .filter((p) => p.total > 0);

  const jumps = [
    { path: "/venues", label: "Venues", icon: "🏛" },
    { path: "/seating", label: "Seating", icon: "🪑" },
    { path: "/menu", label: "Menu", icon: "🍽" },
    { path: "/playlist", label: "Playlist", icon: "🎵" },
    { path: "/gifts", label: "Gifts", icon: "🎁" },
    { path: "/vendors", label: "Vendors", icon: "📇" },
  ];

  return (
    <div>
      <div
        className="card"
        style={{
          background: "linear-gradient(135deg, var(--blush) 0%, var(--sky) 50%, var(--butter) 100%)",
          border: "none",
          padding: "40px 44px",
          marginBottom: 28,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div style={{ position: "relative", zIndex: 2 }}>
          <div className="eyebrow" style={{ color: "var(--ink-soft)", marginBottom: 12 }}>
            Our day
          </div>
          <div
            style={{
              fontSize: 58,
              lineHeight: 1,
              fontStyle: "italic",
              marginBottom: 8,
              fontFamily: "var(--serif)",
              color: "var(--ink)",
            }}
          >
            {partnerA}{" "}
            <span className="script" style={{ color: "var(--rose)", fontStyle: "normal" }}>
              &amp;
            </span>{" "}
            {partnerB}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              marginTop: 14,
              flexWrap: "wrap",
            }}
          >
            <div style={{ fontSize: 17, color: "var(--ink-soft)" }}>
              {formatDate(data.couple.date)} · {data.couple.venueCity}
            </div>
            <div
              style={{
                fontFamily: "var(--serif)",
                fontSize: 36,
                fontStyle: "italic",
                color: "var(--rose)",
              }}
            >
              {days}{" "}
              <span
                style={{
                  fontSize: 15,
                  color: "var(--ink-soft)",
                  fontStyle: "normal",
                  fontFamily: "var(--sans)",
                }}
              >
                days to go
              </span>
            </div>
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            right: -30,
            top: -30,
            fontSize: 260,
            opacity: 0.08,
            color: "var(--rose)",
            fontFamily: "var(--script)",
            lineHeight: 1,
            pointerEvents: "none",
          }}
        >
          ♥
        </div>
      </div>

      <div className="grid g-4" style={{ marginBottom: 28 }}>
        <StatCard
          eyebrow="Budget health"
          main={`${Math.round(budgetPct)}%`}
          sub={`${formatMoney(budgetCommitted)} of ${formatMoney(data.budgetTotal)}`}
          progressPct={budgetPct}
          progressClass={budgetPct > 90 ? "err" : budgetPct > 70 ? "warn" : "ok"}
          onClick={() => navigate("/budget")}
        />
        <StatCard
          eyebrow="RSVPs"
          main={`${totalConfirmed}/${data.guests.length + plusOnes}`}
          sub={`${rsvpPending} pending · ${rsvpNo} declined`}
          onClick={() => navigate("/guests")}
        >
          <div
            style={{
              display: "flex",
              gap: 4,
              marginTop: 8,
              height: 6,
              borderRadius: 3,
              overflow: "hidden",
            }}
          >
            <div style={{ flex: rsvpYes, background: "var(--ok)" }} />
            <div style={{ flex: rsvpPending || 0.01, background: "var(--butter-deep)" }} />
            <div style={{ flex: rsvpNo || 0.01, background: "var(--blush-deep)" }} />
          </div>
        </StatCard>
        <StatCard
          eyebrow="Planning progress"
          main={`${todosPct}%`}
          sub={`${todosDone} of ${data.todos.length} tasks done`}
          progressPct={todosPct}
          progressClass="ok"
          onClick={() => navigate("/todos")}
        />
        <StatCard
          eyebrow="Vendors"
          main={`${vendorsBooked}/${data.vendors.length}`}
          sub="booked & confirmed"
          onClick={() => navigate("/vendors")}
        />
      </div>

      <div className="grid" style={{ gridTemplateColumns: "1.3fr 1fr", gap: 24, marginBottom: 28 }}>
        <div className="card">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              marginBottom: 16,
            }}
          >
            <div>
              <div className="card-title">Next up</div>
              <div className="card-sub">Tasks waiting on you &amp; {partnerB}</div>
            </div>
            <button className="btn btn-sm" onClick={() => navigate("/todos")}>
              See all →
            </button>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {upcoming.map((t) => (
              <div
                key={t.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "10px 4px",
                  borderBottom: "1px solid var(--line-soft)",
                }}
              >
                <div
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: 6,
                    border: "1.5px solid var(--line)",
                    flexShrink: 0,
                  }}
                />
                <div style={{ flex: 1 }}>{t.title}</div>
                <span className="chip">{t.bucket}</span>
                <span className="chip chip-blush">{t.owner}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-title">The countdown</div>
          <div className="card-sub">Where we are in the timeline</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 8 }}>
            {phases.length === 0 && (
              <div style={{ color: "var(--ink-muted)", fontSize: 13, fontStyle: "italic" }}>
                Add tasks on the to-do page to see progress by timeline.
              </div>
            )}
            {phases.map((p) => (
              <div key={p.label}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 12.5,
                    marginBottom: 4,
                  }}
                >
                  <span>{p.label}</span>
                  <span style={{ color: "var(--ink-muted)" }}>{p.pct}%</span>
                </div>
                <div className="progress">
                  <div
                    className={"progress-fill" + (p.pct === 100 ? " ok" : "")}
                    style={{ width: p.pct + "%" }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: "1fr 1fr 1fr", gap: 24, marginBottom: 28 }}>
        <div className="card">
          <div className="card-title">Palette</div>
          <div className="card-sub">Our colours</div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 8,
              marginTop: 8,
            }}
          >
            {data.palette.map((c) => (
              <div key={c.id} style={{ textAlign: "center" }}>
                <div
                  style={{
                    background: c.hex,
                    height: 56,
                    borderRadius: 12,
                    marginBottom: 6,
                    boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.04)",
                  }}
                />
                <div style={{ fontSize: 11, color: "var(--ink-soft)" }}>{c.name}</div>
              </div>
            ))}
          </div>
          <button
            className="btn btn-sm"
            style={{ marginTop: 12, width: "100%" }}
            onClick={() => navigate("/inspiration")}
          >
            View inspiration board →
          </button>
        </div>

        <div className="card">
          <div className="card-title">Recent activity</div>
          <div className="card-sub">The last little wins</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 8 }}>
            {activity.length === 0 && (
              <div style={{ color: "var(--ink-muted)", fontSize: 13, fontStyle: "italic" }}>
                Nothing yet — as you book vendors, log payments and pin ideas, they'll show up
                here.
              </div>
            )}
            {activity.map((a, i) => (
              <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: "50%",
                    background: "var(--cream-2)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    fontSize: 14,
                  }}
                >
                  {a.icon}
                </div>
                <div style={{ flex: 1, fontSize: 13 }}>
                  <div>{a.text}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-title">Jump to</div>
          <div className="card-sub">Everywhere in the plan</div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 8,
              marginTop: 8,
            }}
          >
            {jumps.map((l) => (
              <button
                key={l.path}
                onClick={() => navigate(l.path)}
                style={{
                  padding: "14px 10px",
                  borderRadius: 12,
                  background: "var(--cream-2)",
                  border: "1px solid var(--line-soft)",
                  textAlign: "left",
                  display: "flex",
                  flexDirection: "column",
                  gap: 4,
                  transition: "all 0.15s",
                  cursor: "pointer",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "var(--blush)";
                  e.currentTarget.style.borderColor = "var(--blush-deep)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "var(--cream-2)";
                  e.currentTarget.style.borderColor = "var(--line-soft)";
                }}
              >
                <span style={{ fontSize: 18 }}>{l.icon}</span>
                <span style={{ fontSize: 13, fontWeight: 500 }}>{l.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="ornament">
        <span>✦</span>
      </div>
      <div
        style={{
          textAlign: "center",
          padding: "8px 0 0",
          color: "var(--ink-muted)",
          fontSize: 13,
        }}
      >
        <div style={{ fontFamily: "var(--script)", fontSize: 22, color: "var(--rose)" }}>
          all of it, for us
        </div>
        <div style={{ marginTop: 4 }}>
          {seatedCount}/{data.guests.filter((g) => g.rsvp === "yes").length} confirmed guests
          seated · {data.inspiration.length} pinned ideas · {data.playlist.length} songs queued
        </div>
      </div>
    </div>
  );
}
