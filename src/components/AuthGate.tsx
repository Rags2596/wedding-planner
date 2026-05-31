import type { ReactNode } from "react";
import { useAuth } from "../hooks/useAuth";
import { LoginScreen } from "./LoginScreen";

/** Renders children only once a user is signed in; otherwise shows the login. */
export function AuthGate({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();

  if (loading) return <div className="loading-screen">Loading our day…</div>;
  if (!session) return <LoginScreen />;
  return <>{children}</>;
}
