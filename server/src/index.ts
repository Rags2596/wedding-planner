import express, { type ErrorRequestHandler, type Request, type Response } from "express";
import cors from "cors";
import { ZodError } from "zod";
import { store } from "./store.js";
import { runOnboarding } from "./onboarding.js";
import {
  collectionKeySchema,
  itemSchema,
  onboardingSchema,
  patchSchema,
  settingsKeySchema,
} from "./validation.js";

const app = express();
const PORT = Number(process.env.PORT ?? 3001);

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ ok: true });
});

/** Whole-world snapshot. `onboarded` gates the UI wizard vs. the app. */
app.get("/api/wedding", (_req: Request, res: Response) => {
  res.json({
    onboarded: store.isOnboarded(),
    data: store.loadAll(),
  });
});

/** Full reset — nukes all tables and the onboarded flag. */
app.post("/api/reset", (_req: Request, res: Response) => {
  store.reset();
  res.json({ ok: true, onboarded: false, data: store.loadAll() });
});

/** Initial onboarding. Seeds palette + default to-dos, sets couple/budget. */
app.post("/api/onboard", (req: Request, res: Response) => {
  const payload = onboardingSchema.parse(req.body);
  runOnboarding(payload);
  res.status(201).json({
    onboarded: true,
    data: store.loadAll(),
  });
});

/** PUT /api/settings/:key — update scalar setting (couple | budgetTotal). */
app.put("/api/settings/:key", (req: Request, res: Response) => {
  const key = settingsKeySchema.parse(req.params.key);
  if (key === "couple") {
    store.setCouple(req.body);
  } else {
    const value = Number(req.body?.value ?? req.body);
    if (!Number.isFinite(value)) {
      res.status(400).json({ error: "budgetTotal must be a number" });
      return;
    }
    store.setBudgetTotal(value);
  }
  res.json({ ok: true });
});

/** Generic collection CRUD. */
app.get("/api/:collection", (req: Request, res: Response) => {
  const key = collectionKeySchema.parse(req.params.collection);
  res.json(store.loadAll()[key]);
});

app.post("/api/:collection", (req: Request, res: Response) => {
  const key = collectionKeySchema.parse(req.params.collection);
  const item = itemSchema.parse(req.body) as { id: string | number };
  store.addItem(key, item);
  res.status(201).json(item);
});

app.patch("/api/:collection/:id", (req: Request, res: Response) => {
  const key = collectionKeySchema.parse(req.params.collection);
  const patch = patchSchema.parse(req.body);
  const ok = store.updateItem(key, String(req.params.id), patch);
  if (!ok) {
    res.status(404).json({ error: "not found" });
    return;
  }
  res.json({ ok: true });
});

app.delete("/api/:collection/:id", (req: Request, res: Response) => {
  const key = collectionKeySchema.parse(req.params.collection);
  const ok = store.removeItem(key, String(req.params.id));
  if (!ok) {
    res.status(404).json({ error: "not found" });
    return;
  }
  res.json({ ok: true });
});

/** PUT /api/:collection — replace the full collection in one shot. */
app.put("/api/:collection", (req: Request, res: Response) => {
  const key = collectionKeySchema.parse(req.params.collection);
  const items = req.body;
  if (!Array.isArray(items)) {
    res.status(400).json({ error: "body must be an array" });
    return;
  }
  for (const item of items) itemSchema.parse(item);
  store.replaceCollection(key, items as { id: string | number }[]);
  res.json({ ok: true, count: items.length });
});

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({ error: "invalid payload", issues: err.issues });
    return;
  }
  console.error(err);
  res.status(500).json({ error: err instanceof Error ? err.message : "server error" });
};
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Wedding planner API listening on http://localhost:${PORT}`);
});
