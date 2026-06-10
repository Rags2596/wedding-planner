import { useState, type FormEvent } from "react";
import { useAuth } from "../hooks/useAuth";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";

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
      <form onSubmit={handleSubmit} className="flex w-[min(340px,86vw)] flex-col gap-4">
        <div className="mb-1.5 text-center not-italic">
          <div className="font-script text-4xl text-[var(--rose)]">♡</div>
          <div className="font-display text-xl text-secondary italic">
            Sign in to our wedding planner
          </div>
        </div>

        <Input
          type="email"
          label="Email"
          name="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
          isRequired
        />

        <Input
          type="password"
          label="Password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          isRequired
        />

        {error && <div className="text-sm text-error-primary not-italic">{error}</div>}

        <Button type="submit" color="primary" size="lg" isLoading={busy} className="w-full">
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </div>
  );
}
