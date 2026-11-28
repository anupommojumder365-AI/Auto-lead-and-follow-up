"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function Login() {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const router = useRouter();
  return (
    <main className="login">
      <section className="login-story">
        <div className="wordmark">
          b2b<span>Advance Lead System</span>
        </div>
        <p className="eyebrow">B2B · LEAD OPERATIONS</p>
        <h1>
          Good relationships.
          <br />
          <em>Better follow-through.</em>
        </h1>
        <p>
          Your lead pipeline, workflow controls and incident desk, in one
          considered workspace.
        </p>
        <div className="login-lines">
          <i />
          <i />
          <i />
        </div>
        <small>Bangladesh · Asia/Dhaka</small>
      </section>
      <section className="login-form">
        <p className="eyebrow">PRIVATE WORKSPACE</p>
        <h2>Welcome back.</h2>
        <p>Sign in to manage your automation.</p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            try {
              const password = new FormData(e.currentTarget).get("password");
              const r = await fetch("/api/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ password }),
              });
              const d = await r.json();
              if (!r.ok) throw new Error(d.error);
              router.refresh();
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Workspace password
            <input
              type="password"
              name="password"
              required
              autoComplete="current-password"
            />
          </label>
          <button className="primary" disabled={busy}>
            {busy ? "Signing in…" : "Enter workspace"}
          </button>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
        </form>
      </section>
    </main>
  );
}
