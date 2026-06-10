# Untitled UI page migration guide

Goal: replace the bespoke form controls and buttons on a page with Untitled UI
components, keep the existing pastel layout/markup, and make it mobile-friendly.
Do NOT change data logic, state, hooks, or repository calls.

## Imports (exact paths)

```ts
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { TextArea } from "@/components/base/textarea/textarea";
import { NativeSelect } from "@/components/base/select/select-native";
import { Checkbox } from "@/components/base/checkbox/checkbox";
```

The shared `Modal`, `StatusChip`, `PageHead`, `StatCard`/`StatMini` components are
ALREADY migrated — keep using them as-is. The custom icon set `I` (from
`../components/Icon`) stays; pass icons via `iconLeading={I.plus}` on Buttons.

## Conversion rules

1. **Text input** — `<input className="input" value={x} onChange={(e)=>set(e.target.value)} />`
   → `<Input label="Label" value={x} onChange={(v) => set(v)} />`
   - UU `Input` onChange gives the **string** directly (not an event).
   - `Input` renders its own label, so REMOVE the surrounding
     `<div className="field"><label className="label">…</label>` wrapper and the
     `<label>`; pass the text via the `label` prop. For number inputs add `type="text"`
     and keep parsing as before (e.g. `onChange={(v) => set(Number(v) || 0)}`).
   - Numeric/`type="number"` inputs: use `<Input type="text" inputMode="numeric" …>`.

2. **Select** — `<select className="select" value={x} onChange={(e)=>set(e.target.value)}>`
   → `<NativeSelect label="Label" value={x} onChange={(e) => set(e.target.value)}
        options={LIST.map((o) => ({ label: o, value: o }))} />`
   - NativeSelect keeps the native event `onChange`. Build `options` from whatever
     the `<option>`s rendered (value + label). Remove the `.field`/`.label` wrapper.

3. **Textarea** — `<textarea className="textarea" value onChange={(e)=>…}>`
   → `<TextArea label="Label" value={x} onChange={(v) => set(v)} />` (onChange gives string).

4. **Checkbox** — `<input type="checkbox" checked={x} onChange={(e)=>set(e.target.checked)} />`
   → `<Checkbox label="Label" isSelected={x} onChange={(v) => set(v)} />` (onChange gives boolean).

5. **Buttons** — `<button className="btn …">` → `<Button …>`:
   - `btn btn-primary` → `<Button color="primary">`
   - `btn` / default → `<Button color="secondary">`
   - `btn-accent` → `<Button color="primary">`
   - `btn-ghost` / subtle → `<Button color="tertiary">`
   - `btn-danger` → `<Button color="primary-destructive">` (or `tertiary-destructive` for subtle)
   - `btn-sm` → add `size="sm"`. Icon-only stays icon-only: `iconLeading={I.x}` with no children.
   - Leading icon: `iconLeading={I.plus}` (NOT as children). Keep `onClick`.
   - For a non-default-width button add `className` as needed (e.g. `className="w-full"`).
   - Valid colors: primary, secondary, tertiary, link-color, link-gray,
     primary-destructive, secondary-destructive, tertiary-destructive, link-destructive.
   - Valid sizes: xs, sm, md, lg, xl.

6. **Form layout inside modals**: wrap fields in `<div className="flex flex-col gap-3.5">`.
   Keep `.field-row` for two-up rows (it already stacks on mobile).

7. **Mobile-friendliness**:
   - Replace fixed multi-column inline grids with the existing `.grid .g-2/.g-3/.g-4`
     classes where possible (they stack on mobile), OR add responsive Tailwind
     (`grid-cols-1 sm:grid-cols-2`).
   - Any wide **table** must scroll horizontally on small screens: wrap it in
     `<div className="overflow-x-auto">`. (Card-reflow is handled later — just make
     sure tables don't break the layout.)
   - Avoid fixed pixel widths that overflow a phone; prefer min-width + wrap.

## Constraints
- Touch ONLY the assigned page file. Do not edit shared components, CSS, or other pages.
- Keep all existing state, handlers, data shapes, and pastel styling intact.
- No `any`. Make sure the file is type-correct against the APIs above.
- See `src/pages/TodosPage.tsx` for a fully-migrated reference example.
