/**
 * Domain types for the wedding-planner API.
 *
 * These mirror the client's `src/data/types.ts`. Keeping them duplicated
 * avoids cross-root tsconfig gymnastics; if they drift, the Zod schemas
 * in `validation.ts` are the source of truth at the API boundary.
 */

export type VenueStatus = "considering" | "shortlisted" | "visiting" | "booked";
export type PaymentStatus =
  | "not-started"
  | "quote-received"
  | "negotiating"
  | "booked"
  | "deposit-paid"
  | "paid"
  | "reserved"
  | "inquiry"
  | "delivered";
export type RsvpStatus = "yes" | "no" | "maybe" | "pending";
export type ThankYouStatus = "sent" | "pending" | "not-started";
export type Side = "Bride" | "Groom" | "Both";
export type Meal = "veg" | "non-veg" | "—";
export type TableShape = "round" | "long";

export interface Couple {
  partnerA: string;
  partnerB: string;
  date: string;
  venueCity: string;
  events: string[];
}

export interface WeddingEvent {
  id: string;
  label: string;
  hint: string;
  order: number;
}

export interface Venue {
  id: string;
  name: string;
  city: string;
  capacity: number;
  price: number;
  status: VenueStatus;
  pros: string;
  cons: string;
  contact: string;
  site: string;
  visited: boolean;
  rating: number;
  photos: string[];
}

export interface BudgetLine {
  id: string;
  category: string;
  vendor: string;
  estimated: number;
  actual: number;
  paid: number;
  status: PaymentStatus;
}

export interface Vendor {
  id: string;
  name: string;
  role: string;
  contact: string;
  phone: string;
  email: string;
  status: PaymentStatus;
  notes: string;
  instagram?: string;
}

export interface Todo {
  id: string;
  title: string;
  bucket: string;
  done: boolean;
  owner: string;
}

export interface InspirationPin {
  id: string;
  color: string;
  note: string;
  tag: string;
  image?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  rotation?: number;
}

export interface PaletteColor {
  id: string;
  name: string;
  hex: string;
}

export interface Guest {
  id: string;
  name: string;
  side: Side;
  relation: string;
  rsvp: RsvpStatus;
  events: string[];
  plusOne: boolean;
  meal: Meal;
  dietary: string;
  phone: string;
  address: string;
  table: number | null;
}

export interface SeatingTable {
  id: number;
  label: string;
  shape: TableShape;
  seats: number;
  x: number;
  y: number;
}

export interface MenuDish {
  id: string;
  section: string;
  course: string;
  item: string;
  veg: boolean;
  spice: number;
}

export interface Song {
  id: string;
  moment: string;
  title: string;
  artist: string;
  energy: number;
}

export interface Gift {
  id: string;
  from: string;
  item: string;
  value: number;
  thankYou: ThankYouStatus;
  event: string;
}

export interface WeddingData {
  couple: Couple;
  budgetTotal: number;
  venues: Venue[];
  budget: BudgetLine[];
  vendors: Vendor[];
  todos: Todo[];
  inspiration: InspirationPin[];
  palette: PaletteColor[];
  guests: Guest[];
  tables: SeatingTable[];
  events: WeddingEvent[];
  menus: MenuDish[];
  playlist: Song[];
  gifts: Gift[];
}

export type CollectionKey =
  | "venues"
  | "budget"
  | "vendors"
  | "todos"
  | "inspiration"
  | "palette"
  | "guests"
  | "tables"
  | "events"
  | "menus"
  | "playlist"
  | "gifts";

export const COLLECTIONS: CollectionKey[] = [
  "venues",
  "budget",
  "vendors",
  "todos",
  "inspiration",
  "palette",
  "guests",
  "tables",
  "events",
  "menus",
  "playlist",
  "gifts",
];

/** Which collections use numeric ids (seating tables) vs string ids. */
export const NUMERIC_ID_COLLECTIONS: ReadonlySet<CollectionKey> = new Set(["tables"]);

export interface OnboardingPayload {
  partnerA: string;
  partnerB: string;
  date: string;
  venueCity: string;
  events: string[];
  eventDefs: WeddingEvent[];
  budgetTotal: number;
}
