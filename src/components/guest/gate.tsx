import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState, type FormEvent } from "react";

import logoAsset from "@/assets/logo.webp.asset.json";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { enterInviteCode } from "@/lib/guest.functions";
import { GUEST_STATE_KEY } from "@/lib/guest-query";

import { FieldError, GoldRule } from "./ornaments";

export function Gate({
  logoUrl,
  initialCode,
  onUnlocked,
}: {
  logoUrl: string | null;
  initialCode: string | undefined;
  onUnlocked: () => void;
}) {
  const queryClient = useQueryClient();
  const enter = useServerFn(enterInviteCode);
  const [code, setCode] = useState(initialCode ?? "");
  const [error, setError] = useState<string>();
  const tried = useRef(false);

  const mutation = useMutation({
    mutationFn: (value: string) => enter({ data: { code: value } }),
    onSuccess: async (result) => {
      if (!result.ok) {
        setError("That code doesn’t match. Check your invitation and try again.");
        return;
      }
      await queryClient.invalidateQueries({ queryKey: GUEST_STATE_KEY });
      onUnlocked();
    },
    onError: () => setError("We couldn’t check the code just now. Please try again."),
  });

  // An invitation link carries the code, so guests who follow it skip the typing.
  useEffect(() => {
    if (initialCode && !tried.current) {
      tried.current = true;
      mutation.mutate(initialCode);
    }
  }, [initialCode, mutation]);

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(undefined);
    if (!code.trim()) {
      setError("Please enter your invitation code.");
      return;
    }
    mutation.mutate(code);
  }

  return (
    <main className="relative z-10 flex min-h-dvh flex-col items-center justify-center bg-logo-bg px-5 py-10">
      <h1 className="sr-only">Christmas At The Krausses’</h1>
      <img
        src={logoUrl ?? logoAsset.url}
        alt="Christmas at the Krausses’ ornament logo"
        width={1254}
        height={1254}
        fetchPriority="high"
        className="logo-blend h-auto w-[min(72vw,20rem)]"
      />
      <form onSubmit={submit} noValidate className="mt-4 w-full max-w-sm text-center">
        <p className="font-script text-3xl text-gold">By invitation</p>
        <GoldRule className="my-4" />
        <Label htmlFor="invite-code" className="text-base">
          Enter your invitation code
        </Label>
        <Input
          id="invite-code"
          name="code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={!!error}
          aria-describedby={error ? "invite-code-error" : undefined}
          className="mt-3 text-center"
        />
        <FieldError id="invite-code-error" message={error} />
        <Button type="submit" size="lg" className="mt-5 w-full" disabled={mutation.isPending}>
          {mutation.isPending ? "Checking…" : "Open the invitation"}
        </Button>
      </form>
    </main>
  );
}
