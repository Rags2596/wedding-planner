import { useMemo, useState } from "react";
import { useWedding } from "../hooks/useWedding";
import { useConfirm } from "../hooks/useConfirm";
import { I } from "../components/Icon";
import { Modal } from "../components/Modal";
import { PageHead } from "../components/PageHead";
import { uid } from "../utils/ids";
import type { MenuDish } from "../data/types";

const SECTION_ACCENTS = ["var(--butter)", "var(--sky)", "var(--blush)", "var(--sage)", "var(--lavender)"];

function emptyDish(section: string): MenuDish {
  return { id: uid("m"), section, course: "Starters", item: "", veg: true, spice: 1 };
}

export function MenuPage() {
  const { data, addItem, updateItem, removeItem } = useWedding();
  const [editing, setEditing] = useState<MenuDish | null>(null);
  const [sectionDraft, setSectionDraft] = useState<string | null>(null);
  const [confirm, confirmNode] = useConfirm();

  const sections = useMemo(() => {
    const seen: string[] = [];
    for (const dish of data.menus) {
      if (!seen.includes(dish.section)) seen.push(dish.section);
    }
    return seen;
  }, [data.menus]);

  const save = async () => {
    if (!editing) return;
    const exists = data.menus.some((x) => x.id === editing.id);
    if (exists) await updateItem("menus", editing.id, editing);
    else await addItem("menus", editing);
    setEditing(null);
  };

  const createSection = () => {
    const name = (sectionDraft ?? "").trim();
    if (!name) return;
    setSectionDraft(null);
    setEditing(emptyDish(name));
  };

  const renderMenu = (section: string, dishes: MenuDish[], accent: string) => {
    const byCourse = dishes.reduce<Record<string, MenuDish[]>>((acc, x) => {
      (acc[x.course] ??= []).push(x);
      return acc;
    }, {});
    return (
      <div key={section} className="card" style={{ background: accent, borderColor: "transparent" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: 6,
          }}
        >
          <div>
            <div className="eyebrow">{dishes.length} {dishes.length === 1 ? "dish" : "dishes"}</div>
            <div
              style={{
                fontFamily: "var(--serif)",
                fontSize: 28,
                fontStyle: "italic",
                marginTop: 4,
              }}
            >
              {section}
            </div>
          </div>
          <button className="btn btn-sm" onClick={() => setEditing(emptyDish(section))}>
            {I.plus} Add
          </button>
        </div>
        <div style={{ marginTop: 20 }}>
          {Object.entries(byCourse).map(([course, items]) => (
            <div key={course} style={{ marginBottom: 20 }}>
              <div
                style={{
                  fontFamily: "var(--script)",
                  fontSize: 22,
                  color: "var(--rose)",
                  marginBottom: 6,
                }}
              >
                {course}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {items.map((x) => (
                  <div
                    key={x.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "6px 0",
                      borderBottom: "1px dotted var(--line)",
                    }}
                  >
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        border: "1.5px solid " + (x.veg ? "var(--ok)" : "var(--err)"),
                        background: x.veg ? "var(--ok)" : "var(--err)",
                        borderRadius: x.veg ? 2 : "50%",
                        flexShrink: 0,
                      }}
                    />
                    <span style={{ flex: 1, fontSize: 14 }}>{x.item}</span>
                    <span style={{ color: "var(--warn)", fontSize: 11 }}>
                      {"●".repeat(x.spice || 0)}
                    </span>
                    <button
                      className="btn btn-sm"
                      style={{ padding: "2px 7px" }}
                      onClick={() => setEditing({ ...x })}
                    >
                      {I.edit}
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      style={{ padding: "2px 7px" }}
                      onClick={() =>
                        confirm(`Remove ${x.item}?`, () => {
                          void removeItem("menus", x.id);
                        })
                      }
                    >
                      {I.trash}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div>
      <PageHead
        eyebrow="Eat, drink, celebrate"
        title="Menu"
        sub="One menu per section — as many as you like. ● = mild, ●●● = spicy. □ veg, ○ non-veg."
        actions={
          <button className="btn btn-primary" onClick={() => setSectionDraft("")}>
            {I.plus} Add section
          </button>
        }
      />

      {sections.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "40px 24px" }}>
          <div style={{ fontFamily: "var(--serif)", fontSize: 22, fontStyle: "italic", marginBottom: 8 }}>
            No menu sections yet
          </div>
          <div style={{ color: "var(--ink-muted)", fontSize: 13.5, marginBottom: 18 }}>
            Add a section for each menu you're serving — name it however you like (e.g. "Welcome drinks", "Dinner", "Brunch", "Reception").
          </div>
          <button className="btn btn-primary" onClick={() => setSectionDraft("")}>
            {I.plus} Add your first section
          </button>
        </div>
      ) : (
        <div className="grid g-2" style={{ gap: 24 }}>
          {sections.map((section, idx) => {
            const dishes = data.menus.filter((d) => d.section === section);
            const accent = SECTION_ACCENTS[idx % SECTION_ACCENTS.length];
            return renderMenu(section, dishes, accent);
          })}
        </div>
      )}

      {sectionDraft !== null && (
        <Modal
          open
          onClose={() => setSectionDraft(null)}
          title="New menu section"
          footer={
            <>
              <button className="btn" onClick={() => setSectionDraft(null)}>Cancel</button>
              <button
                className="btn btn-primary"
                onClick={createSection}
                disabled={!sectionDraft.trim()}
              >
                Create & add dish
              </button>
            </>
          }
        >
          <div className="field">
            <label className="label">Section name</label>
            <input
              className="input"
              value={sectionDraft}
              onChange={(e) => setSectionDraft(e.target.value)}
              autoFocus
              placeholder="e.g. Welcome drinks, Dinner, Brunch"
              onKeyDown={(e) => {
                if (e.key === "Enter" && sectionDraft.trim()) createSection();
              }}
            />
          </div>
        </Modal>
      )}

      {editing && (
        <Modal
          open
          onClose={() => setEditing(null)}
          title={data.menus.some((x) => x.id === editing.id) ? "Edit dish" : "Add dish"}
          footer={
            <>
              <button className="btn" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={() => { void save(); }}>Save</button>
            </>
          }
        >
          <div className="field">
            <label className="label">Dish</label>
            <input
              className="input"
              value={editing.item}
              onChange={(e) => setEditing({ ...editing, item: e.target.value })}
              autoFocus
            />
          </div>
          <div className="field-row">
            <div className="field">
              <label className="label">Section</label>
              <input
                className="input"
                list="menu-sections"
                value={editing.section}
                onChange={(e) => setEditing({ ...editing, section: e.target.value })}
              />
              <datalist id="menu-sections">
                {sections.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>
            <div className="field">
              <label className="label">Course</label>
              <input
                className="input"
                value={editing.course}
                onChange={(e) => setEditing({ ...editing, course: e.target.value })}
              />
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label className="label">Spice level</label>
              <select
                className="select"
                value={editing.spice}
                onChange={(e) => setEditing({ ...editing, spice: +e.target.value })}
              >
                <option value={0}>None</option>
                <option value={1}>Mild</option>
                <option value={2}>Medium</option>
                <option value={3}>Spicy</option>
              </select>
            </div>
            <div className="field">
              <label className="label">Diet</label>
              <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13, paddingTop: 8 }}>
                <input
                  type="checkbox"
                  checked={editing.veg}
                  onChange={(e) => setEditing({ ...editing, veg: e.target.checked })}
                />{" "}
                Vegetarian
              </label>
            </div>
          </div>
        </Modal>
      )}
      {confirmNode}
    </div>
  );
}
