"use client";

import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BarChart3 } from "lucide-react";
import { Suspense } from "react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not login");
      const next = searchParams.get("next") || "/";
      router.replace(next.startsWith("/") && !next.startsWith("//") ? next : "/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not login");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="card w-full max-w-md p-7">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-rose text-white">
            <BarChart3 size={22} />
          </div>
          <div>
            <div className="font-display text-2xl leading-none">MeeshoConnect</div>
            <div className="mt-1 text-sm text-ink-soft">Seller profit desk</div>
          </div>
        </div>
        <h1 className="font-display text-3xl">Login</h1>
        <p className="mt-2 text-sm text-ink-soft">Sign in to open your profit, orders, and label tools.</p>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium">
            Username
            <input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              className="mt-2 w-full rounded-2xl border border-line bg-paper px-4 py-3"
            />
          </label>
          <label className="block text-sm font-medium">
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              className="mt-2 w-full rounded-2xl border border-line bg-paper px-4 py-3"
            />
          </label>
          {error ? <div className="rounded-2xl bg-loss-soft px-4 py-3 text-sm text-loss">{error}</div> : null}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-rose px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy ? "Signing in…" : "Login"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-ink-soft">Loading login…</div>}>
      <LoginForm />
    </Suspense>
  );
}
