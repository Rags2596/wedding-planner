import { useMemo, useState } from "react";
import { useWedding } from "../hooks/useWedding";
import { useConfirm } from "../hooks/useConfirm";
import { I } from "../components/Icon";
import { Modal } from "../components/Modal";
import { PageHead } from "../components/PageHead";
import { uid } from "../utils/ids";
import type { MenuDish } from "../data/types";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { NativeSelect } from "@/components/base/select/select-native";
import { Checkbox } from "@/components/base/checkbox/checkbox";

const SPICE_OPTIONS = [
  { label: "None", value: "0" },
  { label: "Mild", value: "1" },
  { label: "Medium", value: "2" },
  { label: "Spicy", value: "3" },
];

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
          <Button size="sm" color="secondary" iconLeading={I.plus} onClick={() => setEditing(emptyDish(section))}>
            Add
          </Button>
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
                    <Button
                      size="sm"
                      color="secondary"
                      iconLeading={I.edit}
                      onClick={() => setEditing({ ...x })}
                    />
                    <Button
                      size="sm"
                      color="tertiary-destructive"
                      iconLeading={I.trash}
                      onClick={() =>
                        confirm(`Remove ${x.item}?`, () => {
                          void removeItem("menus", x.id);
                        })
                      }
                    />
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
          <Button color="primary" iconLeading={I.plus} onClick={() => setSectionDraft("")}>
            Add section
          </Button>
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
          <Button color="primary" iconLeading={I.plus} onClick={() => setSectionDraft("")}>
            Add your first section
          </Button>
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
              <Button color="secondary" onClick={() => setSectionDraft(null)}>
                Cancel
              </Button>
              <Button
                color="primary"
                onClick={createSection}
                isDisabled={!sectionDraft.trim()}
              >
                Create & add dish
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-3.5">
            <Input
              label="Section name"
              value={sectionDraft}
              onChange={(v) => setSectionDraft(v)}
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
              label="Dish"
              value={editing.item}
              onChange={(v) => setEditing({ ...editing, item: v })}
              autoFocus
            />
            <div className="field-row">
              <Input
                label="Section"
                value={editing.section}
                onChange={(v) => setEditing({ ...editing, section: v })}
              />
              <Input
                label="Course"
                value={editing.course}
                onChange={(v) => setEditing({ ...editing, course: v })}
              />
            </div>
            <div className="field-row">
              <NativeSelect
                label="Spice level"
                value={String(editing.spice)}
                onChange={(e) => setEditing({ ...editing, spice: +e.target.value })}
                options={SPICE_OPTIONS}
              />
              <div className="field" style={{ justifyContent: "flex-end" }}>
                <Checkbox
                  label="Vegetarian"
                  isSelected={editing.veg}
                  onChange={(v) => setEditing({ ...editing, veg: v })}
                />
              </div>
            </div>
          </div>
        </Modal>
      )}
      {confirmNode}
    </div>
  );
}
