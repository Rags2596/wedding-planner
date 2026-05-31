import { useState } from "react";
import { useWedding } from "../hooks/useWedding";
import { useConfirm } from "../hooks/useConfirm";
import { I } from "../components/Icon";
import { Modal } from "../components/Modal";
import { PageHead } from "../components/PageHead";
import { StatMini2 } from "../components/StatCards";
import { uid } from "../utils/ids";
import type { Song } from "../data/types";

const GENERIC_MOMENTS = ["First dance", "Cocktail hour", "Last dance", "Processional"];

function emptySong(defaultMoment: string): Song {
  return { id: uid("pl"), moment: defaultMoment, title: "", artist: "", energy: 3 };
}

export function PlaylistPage() {
  const { data, addItem, updateItem, removeItem } = useWedding();
  const [editing, setEditing] = useState<Song | null>(null);
  const [confirm, confirmNode] = useConfirm();

  const eventLabels = data.events.map((e) => e.label);
  const momentSuggestions = Array.from(new Set([...eventLabels, ...GENERIC_MOMENTS]));
  const defaultMoment = momentSuggestions[0] ?? "Reception";

  const byMoment = data.playlist.reduce<Record<string, Song[]>>((acc, x) => {
    (acc[x.moment] ??= []).push(x);
    return acc;
  }, {});

  const save = async () => {
    if (!editing) return;
    const exists = data.playlist.some((p) => p.id === editing.id);
    if (exists) await updateItem("playlist", editing.id, editing);
    else await addItem("playlist", editing);
    setEditing(null);
  };

  return (
    <div>
      <PageHead
        eyebrow="The soundtrack of us"
        title="Playlist"
        sub="Song choices for each moment of the weekend — from baraat dhols to a slow last dance."
        actions={
          <button className="btn btn-primary" onClick={() => setEditing(emptySong(defaultMoment))}>
            {I.plus} Add song
          </button>
        }
      />

      <div className="grid g-4" style={{ marginBottom: 24 }}>
        <StatMini2 eyebrow="Songs chosen" val={data.playlist.length} sub="across all moments" />
        <StatMini2
          eyebrow="Approx. time"
          val={`${Math.round(((data.playlist.length * 3.5) / 60) * 10) / 10} hrs`}
          sub="at ~3.5 min/song"
        />
        <StatMini2
          eyebrow="Moments covered"
          val={Object.keys(byMoment).length}
          sub={momentSuggestions.length > 0 ? `of ${momentSuggestions.length} suggestions` : "distinct moments"}
        />
        <StatMini2
          eyebrow="High energy"
          val={data.playlist.filter((p) => p.energy >= 4).length}
          sub="bangers queued"
        />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {Object.keys(byMoment).map((moment) => {
          const songs = byMoment[moment];
          return (
            <div key={moment} className="card">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 14,
                }}
              >
                <div>
                  <div className="eyebrow" style={{ marginBottom: 4 }}>
                    {songs.length} song{songs.length !== 1 ? "s" : ""}
                  </div>
                  <div style={{ fontFamily: "var(--serif)", fontSize: 22, fontStyle: "italic" }}>
                    {moment}
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column" }}>
                {songs.map((s, i) => (
                  <div
                    key={s.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 14,
                      padding: "10px 0",
                      borderTop: i > 0 ? "1px solid var(--line-soft)" : "none",
                    }}
                  >
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: "50%",
                        background: "var(--cream-2)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                        fontFamily: "var(--serif)",
                        fontStyle: "italic",
                        color: "var(--ink-muted)",
                      }}
                    >
                      {i + 1}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 500, fontSize: 14 }}>{s.title}</div>
                      <div style={{ color: "var(--ink-muted)", fontSize: 12.5 }}>{s.artist}</div>
                    </div>
                    <div style={{ display: "flex", gap: 2 }}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <div
                          key={n}
                          style={{
                            width: 3,
                            height: 6 + n * 3,
                            borderRadius: 1,
                            background: n <= s.energy ? "var(--rose)" : "var(--line)",
                          }}
                        />
                      ))}
                    </div>
                    <button className="btn btn-sm" onClick={() => setEditing({ ...s })}>
                      {I.edit}
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() =>
                        confirm(`Remove "${s.title}"?`, () => {
                          void removeItem("playlist", s.id);
                        })
                      }
                    >
                      {I.trash}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {editing && (
        <Modal
          open
          onClose={() => setEditing(null)}
          title={data.playlist.some((p) => p.id === editing.id) ? "Edit song" : "Add song"}
          footer={
            <>
              <button className="btn" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={() => { void save(); }}>Save</button>
            </>
          }
        >
          <div className="field">
            <label className="label">Song title</label>
            <input
              className="input"
              value={editing.title}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              autoFocus
            />
          </div>
          <div className="field">
            <label className="label">Artist</label>
            <input
              className="input"
              value={editing.artist}
              onChange={(e) => setEditing({ ...editing, artist: e.target.value })}
            />
          </div>
          <div className="field-row">
            <div className="field">
              <label className="label">Moment</label>
              <input
                className="input"
                list="playlist-moments"
                value={editing.moment}
                onChange={(e) => setEditing({ ...editing, moment: e.target.value })}
              />
              <datalist id="playlist-moments">
                {momentSuggestions.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
            </div>
            <div className="field">
              <label className="label">Energy</label>
              <select
                className="select"
                value={editing.energy}
                onChange={(e) => setEditing({ ...editing, energy: +e.target.value })}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} / 5
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Modal>
      )}
      {confirmNode}
    </div>
  );
}
