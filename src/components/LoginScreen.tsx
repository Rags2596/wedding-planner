import { useState, type FormEvent } from "react";
import { useAuth } from "../hooks/useAuth";

export function LoginScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await signIn(email.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in");
      setBusy(false);
    }
  }

  return (
    <div className="loading-screen">
      <form
        onSubmit={handleSubmit}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 14,
          width: "min(340px, 86vw)",
          fontFamily: "var(--sans)",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 6 }}>
          <div style={{ fontSize: 26, fontStyle: "normal" }}>♡</div>
          <div style={{ fontStyle: "normal", color: "var(--ink-soft)" }}>
            Sign in to our wedding planner
          </div>
        </div>

        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontSize: 13, color: "var(--ink-muted)" }}>Email</span>
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={inputStyle}
          />
        </label>

        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontSize: 13, color: "var(--ink-muted)" }}>Password</span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={inputStyle}
          />
        </label>

        {error && (
          <div style={{ fontSize: 13, color: "#b4453d", fontStyle: "normal" }}>{error}</div>
        )}

        <button type="submit" disabled={busy} style={buttonStyle}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  padding: "9px 11px",
  borderRadius: 8,
  border: "1px solid var(--line, #e4d9de)",
  fontSize: 15,
  fontFamily: "var(--sans)",
};

const buttonStyle: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: 8,
  border: "none",
  background: "var(--ink, #3d3139)",
  color: "#fff",
  fontSize: 15,
  cursor: "pointer",
  fontFamily: "var(--sans)",
};
