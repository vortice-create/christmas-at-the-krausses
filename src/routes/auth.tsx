import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Host sign-in | Christmas At The Krausses’" },
      { name: "description", content: "Sign in to manage the Christmas gathering." },
      { property: "og:title", content: "Host sign-in | Christmas At The Krausses’" },
      { property: "og:description", content: "Sign in to manage the Christmas gathering." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/host", replace: true });
    });
  }, [navigate]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(undefined);
    setNotice(undefined);
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) setError("That email and password didn’t work. Please try again.");
        else await navigate({ to: "/host", replace: true });
      } else if (mode === "signup") {
        if (password.length < 8) {
          setError("Please choose a password with at least 8 characters.");
          return;
        }
        const { data, error: err } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth` },
        });
        if (err) setError(err.message);
        else if (data.session) await navigate({ to: "/host", replace: true });
        else setNotice("Check your email for a confirmation link, then come back and sign in.");
      } else {
        const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (err) setError(err.message);
        else setNotice("If that address has an account, a reset link is on its way.");
      }
    } finally {
      setBusy(false);
    }
  }

  const title =
    mode === "signin" ? "Host sign-in" : mode === "signup" ? "Create a host account" : "Reset your password";

  return (
    <main className="relative z-10 flex min-h-dvh items-center justify-center px-5 py-10">
      <div className="w-full max-w-md rounded-md border bg-card p-6 shadow-xl sm:p-8">
        <p className="eyebrow text-gold">Christmas At The Krausses’</p>
        <h1 className="mt-2 font-display text-4xl">{title}</h1>
        {mode === "signup" ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Only email addresses the family has named as hosts get access to the host area.
          </p>
        ) : null}
        <form onSubmit={submit} className="mt-6 grid gap-5">
          <div>
            <Label htmlFor="auth-email">Email</Label>
            <Input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-2"
            />
          </div>
          {mode !== "forgot" ? (
            <div>
              <Label htmlFor="auth-password">Password</Label>
              <Input
                id="auth-password"
                type="password"
                required
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-2"
              />
            </div>
          ) : null}
          {error ? (
            <p role="alert" className="text-sm font-medium">
              {error}
            </p>
          ) : null}
          {notice ? (
            <p role="status" className="rounded-md border border-gold/60 bg-wine p-3 text-sm">
              {notice}
            </p>
          ) : null}
          <Button type="submit" size="lg" disabled={busy}>
            {busy
              ? "One moment…"
              : mode === "signin"
                ? "Sign in"
                : mode === "signup"
                  ? "Create account"
                  : "Send reset link"}
          </Button>
        </form>
        <div className="mt-6 flex flex-col items-start gap-2 text-sm">
          {mode !== "signin" ? (
            <Button variant="link" className="h-auto p-0" onClick={() => setMode("signin")}>
              Back to sign in
            </Button>
          ) : (
            <>
              <Button variant="link" className="h-auto p-0" onClick={() => setMode("signup")}>
                First time here? Create your host account
              </Button>
              <Button variant="link" className="h-auto p-0" onClick={() => setMode("forgot")}>
                Forgot your password?
              </Button>
            </>
          )}
          <Link to="/" className="text-muted-foreground underline underline-offset-4">
            Back to the invitation
          </Link>
        </div>
      </div>
    </main>
  );
}
