import { useState, type CSSProperties, type MouseEvent } from "react";
import { useWedding } from "../hooks/useWedding";
import { useConfirm } from "../hooks/useConfirm";
import { I } from "../components/Icon";
import { Modal } from "../components/Modal";
import { PageHead } from "../components/PageHead";
import { StatMini2 } from "../components/StatCards";
import { formatMoney } from "../utils/format";
import { uid } from "../utils/ids";
import type { Gift, ThankYouStatus } from "../data/types";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { NativeSelect } from "@/components/base/select/select-native";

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
          <Button
            size="sm"
            color="primary"
            iconLeading={I.plus}
            onClick={() => setEditing(emptyGift(defaultEvent))}
          >
            Add gift
          </Button>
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
        <div className="overflow-x-auto">
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 640 }}>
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
                  <Button
                    size="sm"
                    color={g.thankYou === "sent" ? "primary" : "secondary"}
                    onClick={(e: MouseEvent) => {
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
                  </Button>
                </td>
                <td style={{ ...td, textAlign: "right" }}>
                  <Button
                    size="sm"
                    color="primary-destructive"
                    iconLeading={I.trash}
                    onClick={(e: MouseEvent) => {
                      e.stopPropagation();
                      confirm(`Remove gift from ${g.from}?`, () => {
                        void removeItem("gifts", g.id);
                      });
                    }}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>

      {editing && (
        <Modal
          open
          onClose={() => setEditing(null)}
          title={data.gifts.some((g) => g.id === editing.id) ? "Edit gift" : "Add gift"}
          footer={
            <>
              {data.gifts.some((g) => g.id === editing.id) && (
                <Button
                  color="tertiary-destructive"
                  onClick={() => {
                    const gift = editing;
                    setEditing(null);
                    confirm(`Remove gift from ${gift.from}?`, () => {
                      void removeItem("gifts", gift.id);
                    });
                  }}
                >
                  Delete
                </Button>
              )}
              <Button color="secondary" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button
                color="primary"
                onClick={() => {
                  void save();
                }}
              >
                Save
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-3.5">
            <Input
              label="From"
              value={editing.from}
              onChange={(v) => setEditing({ ...editing, from: v })}
              autoFocus
            />
            <Input
              label="Gift"
              value={editing.item}
              onChange={(v) => setEditing({ ...editing, item: v })}
            />
            <div className="field-row">
              <NativeSelect
                label="Event"
                value={editing.event}
                onChange={(e) => setEditing({ ...editing, event: e.target.value })}
                options={Array.from(new Set([...eventOptions, editing.event])).map((o) => ({
                  label: o,
                  value: o,
                }))}
              />
              <Input
                label="Value ($)"
                type="text"
                inputMode="numeric"
                value={String(editing.value)}
                onChange={(v) => setEditing({ ...editing, value: Number(v) || 0 })}
              />
            </div>
            <NativeSelect
              label="Thank-you status"
              value={editing.thankYou}
              onChange={(e) =>
                setEditing({ ...editing, thankYou: e.target.value as ThankYouStatus })
              }
              options={[
                { label: "Not started", value: "not-started" },
                { label: "Writing", value: "pending" },
                { label: "Sent", value: "sent" },
              ]}
            />
          </div>
        </Modal>
      )}
      {confirmNode}
    </div>
  );
}
