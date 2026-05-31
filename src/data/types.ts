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
export type Owner = "Both" | "Priya" | "James" | string;
export type Meal = "veg" | "non-veg" | "—";
export type TableShape = "round" | "long";

export interface Couple {
  partnerA: string;
  partnerB: string;
  date: string;
  venueCity: string;
  /** IDs of events in the `events` collection this couple is having. */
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
  owner: Owner;
}

export interface InspirationPin {
  id: string;
  color: string;
  note: string;
  tag: string;
  /** Optional image — either a remote URL or a base64 data URL from an upload. */
  image?: string;
  /**
   * Free-form canvas placement. Optional for legacy pins; defaulted at render time.
   * `x`/`y` are the pin's center; `width`/`height` are its unrotated size in px;
   * `rotation` is in degrees.
   */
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
  /** Free-form section name ("Indian dinner", "Welcome drinks"). Groups dishes on the menu page. */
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

/**
 * Keys of WeddingData whose value is an array of items with an id —
 * used by the repository's CRUD item helpers.
 */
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

export type ItemOf<K extends CollectionKey> = WeddingData[K] extends readonly (infer U)[]
  ? U
  : never;

export type ItemId<K extends CollectionKey> = ItemOf<K> extends { id: infer I } ? I : never;

export interface OnboardingPayload {
  partnerA: string;
  partnerB: string;
  date: string;
  venueCity: string;
  events: string[];
  eventDefs: WeddingEvent[];
  budgetTotal: number;
}
