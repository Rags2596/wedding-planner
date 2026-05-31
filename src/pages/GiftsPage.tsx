import { useState, type CSSProperties } from "react";
import { useWedding } from "../hooks/useWedding";
import { useConfirm } from "../hooks/useConfirm";
import { I } from "../components/Icon";
import { Modal } from "../components/Modal";
import { PageHead } from "../components/PageHead";
import { StatMini2 } from "../components/StatCards";
import { formatMoney } from "../utils/format";
import { uid } from "../utils/ids";
import type { Gift, ThankYouStatus } from "../data/types";

const th: CSSProperties = { textAlign: "left", padding: "11px 14px", fontWeight: 500 };
const td: CSSProperties = { padding: "11px 14px", fontSize: 13.5, verticalAlign: "top" };

function emptyGift(defaultEvent: string): Gift {
  return {
    id: uid("gf"),
    from: "",
    item: "",
    value: 0,
    thankYou: "not-started",
    event: defaultEvent,
  };
}

export function GiftsPage() {
  const { data, addItem, updateItem, removeItem } = useWedding();
  const [editing, setEditing] = useState<Gift | null>(null);
  const [confirm, confirmNode] = useConfirm();

  const eventOptions = Array.from(
    new Set([...data.events.map((e) => e.label), "Other"]),
  );
  const defaultEvent = eventOptions[0] ?? "Other";

  const total = data.gifts.reduce((s, g) => s + (g.value || 0), 0);
  const sent = data.gifts.filter((g) => g.thankYou === "sent").length;
  const pending = data.gifts.filter((g) => g.thankYou !== "sent").length;

  const save = async () => {
    if (!editing) return;
    const exists = data.gifts.some((g) => g.id === editing.id);
    if (exists) await updateItem("gifts", editing.id, editing);
    else await addItem("gifts", editing);
    setEditing(null);
  };

  return (
    <div>
      <PageHead
        eyebrow="Received with love"
        title="Gifts"
        sub="Track what came in, from whom, and which thank-you notes still need writing."
        actions={
          <button className="btn btn-primary" onClick={() => setEditing(emptyGift(defaultEvent))}>
            {I.plus} Add gift
          </button>
        }
      />

      <div className="grid g-4" style={{ marginBottom: 24 }}>
        <StatMini2
          eyebrow="Gifts received"
          val={data.gifts.length}
          sub={`from ${new Set(data.gifts.map((g) => g.from)).size} givers`}
        />
        <StatMini2 eyebrow="Total value" val={formatMoney(total)} sub="approximate" />
        <StatMini2 eyebrow="Thank-yous sent" val={sent} sub={`of ${data.gifts.length}`} />
        <StatMini2
          eyebrow="Still to write"
          val={pending}
          sub={pending === 0 ? "all caught up ♡" : "don't forget!"}
        />
      </div>

      <div className="card-flush">
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr
              style={{
                background: "var(--cream-2)",
                fontSize: 11.5,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "var(--ink-muted)",
              }}
            >
              <th style={th}>From</th>
              <th style={th}>Gift</th>
              <th style={th}>Event</th>
              <th style={{ ...th, textAlign: "right" }}>Value</th>
              <th style={th}>Thank you</th>
              <th style={th}></th>
            </tr>
          </thead>
          <tbody>
            {data.gifts.map((g) => (
              <tr
                key={g.id}
                style={{ borderTop: "1px solid var(--line-soft)", cursor: "pointer" }}
                onClick={() => setEditing({ ...g })}
              >
                <td style={td}>
                  <strong style={{ fontWeight: 500 }}>{g.from}</strong>
                </td>
                <td style={td}>{g.item}</td>
                <td style={td}>
                  <span className="chip">{g.event}</span>
                </td>
                <td style={{ ...td, textAlign: "right" }} className="mono">
                  {formatMoney(g.value)}
                </td>
                <td style={td}>
                  <button
                    className={"btn btn-sm" + (g.thankYou === "sent" ? " btn-accent" : "")}
                    onClick={(e) => {
                      e.stopPropagation();
                      void updateItem("gifts", g.id, {
                        thankYou: g.thankYou === "sent" ? "pending" : "sent",
                      });
                    }}
                  >
                    {g.thankYou === "sent"
                      ? "✓ Sent"
                      : g.thankYou === "pending"
                        ? "Pending"
                        : "Not started"}
                  </button>
                </td>
                <td style={{ ...td, textAlign: "right" }}>
                  <button
                    className="btn btn-sm btn-danger"
                    onClick={(e) => {
                      e.stopPropagation();
                      confirm(`Remove gift from ${g.from}?`, () => {
                        void removeItem("gifts", g.id);
                      });
                    }}
                  >
                    {I.trash}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <Modal
          open
          onClose={() => setEditing(null)}
          title={data.gifts.some((g) => g.id === editing.id) ? "Edit gift" : "Add gift"}
          footer={
            <>
              <button className="btn" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={() => { void save(); }}>Save</button>
            </>
          }
        >
          <div className="field">
            <label className="label">From</label>
            <input
              className="input"
              value={editing.from}
              onChange={(e) => setEditing({ ...editing, from: e.target.value })}
              autoFocus
            />
          </div>
          <div className="field">
            <label className="label">Gift</label>
            <input
              className="input"
              value={editing.item}
              onChange={(e) => setEditing({ ...editing, item: e.target.value })}
            />
          </div>
          <div className="field-row">
            <div className="field">
              <label className="label">Event</label>
              <input
                className="input"
                list="gift-events"
                value={editing.event}
                onChange={(e) => setEditing({ ...editing, event: e.target.value })}
              />
              <datalist id="gift-events">
                {eventOptions.map((o) => (
                  <option key={o} value={o} />
                ))}
              </datalist>
            </div>
            <div className="field">
              <label className="label">Value ($)</label>
              <input
                className="input"
                type="number"
                value={editing.value}
                onChange={(e) => setEditing({ ...editing, value: +e.target.value })}
              />
            </div>
          </div>
          <div className="field">
            <label className="label">Thank-you status</label>
            <select
              className="select"
              value={editing.thankYou}
              onChange={(e) =>
                setEditing({ ...editing, thankYou: e.target.value as ThankYouStatus })
              }
            >
              <option value="not-started">Not started</option>
              <option value="pending">Writing</option>
              <option value="sent">Sent</option>
            </select>
          </div>
        </Modal>
      )}
      {confirmNode}
    </div>
  );
}
