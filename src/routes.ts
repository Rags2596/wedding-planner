export interface RouteDef {
  path: string;
  label: string;
}

export const ROUTES: RouteDef[] = [
  { path: "/", label: "Overview" },
  { path: "/venues", label: "Venues" },
  { path: "/budget", label: "Budget" },
  { path: "/vendors", label: "Vendors" },
  { path: "/todos", label: "To-do" },
  { path: "/inspiration", label: "Inspiration" },
  { path: "/seating", label: "Seating" },
  { path: "/guests", label: "Guests" },
  { path: "/menu", label: "Menu" },
  { path: "/playlist", label: "Playlist" },
  { path: "/gifts", label: "Gifts" },
  { path: "/settings", label: "Settings" },
];
