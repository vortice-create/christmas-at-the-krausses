import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { EventRow } from "@/lib/host-data";
import { setActiveEvent, setInviteCode, startNextYear } from "@/lib/host.functions";

function CopyField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <Label>{label}</Label>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <input
          readOnly
          value={value}
          aria-label={label}
          onFocus={(e) => e.currentTarget.select()}
          className="h-11 min-w-0 flex-1 rounded-md border border-input bg-background/50 px-3 text-sm"
        />
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            navigator.clipboard.writeText(value).then(
              () => toast.success("Copied."),
              () => toast.message("Select the text and copy it."),
            )
          }
        >
          Copy
        </Button>
      </div>
    </div>
  );
}

export function HostAccess({ event }: { event: EventRow }) {
  const queryClient = useQueryClient();
  const setCode = useServerFn(setInviteCode);
  const [code, setCodeValue] = useState("");
  const [saved, setSaved] = useState<string>();
  const [error, setError] = useState<string>();
  const origin = window.location.origin;

  const mutation = useMutation({
    mutationFn: () => setCode({ data: { eventId: event.id, code } }),
    onSuccess: async () => {
      setSaved(code.trim());
      setCodeValue("");
      await queryClient.invalidateQueries({ queryKey: ["host", "events"] });
      toast.success("Invitation code updated.");
    },
    onError: () => setError("Could not save the code. Please try again."),
  });

  return (
    <div className="grid gap-8">
      <section className="grid gap-4">
        <h2 className="font-display text-3xl">Invitation link</h2>
        <p className="text-sm text-muted-foreground">
          Guests open this address and enter the invitation code.{" "}
          {event.invite_code_hash ? "A code is currently set." : "No code is set, so nobody can get in yet."}
        </p>
        <CopyField label="Site address" value={origin} />
        {saved ? (
          <div className="grid gap-4 rounded-md border border-gold bg-wine p-4">
            <p className="text-sm">
              New code saved: <strong>{saved}</strong>. For safety the code is stored scrambled, so copy
              it or the one-tap link now. You can always set a new one.
            </p>
            <CopyField label="One-tap invitation link (code included)" value={`${origin}/?code=${encodeURIComponent(saved)}`} />
          </div>
        ) : null}
      </section>

      <form
        className="grid gap-4"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          setError(undefined);
          if (code.trim().length < 6) {
            setError("Use at least 6 characters.");
            return;
          }
          mutation.mutate();
        }}
      >
        <h2 className="font-display text-3xl">Set a new invitation code</h2>
        <p className="text-sm text-muted-foreground">
          Changing the code signs every guest out until they enter the new one. Their RSVPs and dishes
          stay saved.
        </p>
        <div>
          <Label htmlFor="new-code">New code</Label>
          <Input
            id="new-code"
            className="mt-2 sm:max-w-sm"
            value={code}
            onChange={(e) => setCodeValue(e.target.value)}
            autoComplete="off"
            aria-describedby={error ? "new-code-error" : undefined}
          />
          {error ? (
            <p id="new-code-error" role="alert" className="mt-1.5 text-sm font-medium">
              {error}
            </p>
          ) : null}
        </div>
        <Button type="submit" className="sm:w-fit" disabled={mutation.isPending}>
          {mutation.isPending ? "Saving…" : "Save new code"}
        </Button>
      </form>
    </div>
  );
}

export function HostYears({
  events,
  viewing,
  onView,
}: {
  events: EventRow[];
  viewing: EventRow;
  onView: (year: number) => void;
}) {
  const queryClient = useQueryClient();
  const create = useServerFn(startNextYear);
  const activate = useServerFn(setActiveEvent);
  const latest = Math.max(...events.map((e) => e.year));
  const [year, setYear] = useState(latest + 1);
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["host", "events"] }),
      queryClient.invalidateQueries({ queryKey: ["guest-state"] }),
    ]);

  const createMutation = useMutation({
    mutationFn: () => create({ data: { fromEventId: viewing.id, year } }),
    onSuccess: async () => {
      await refresh();
      toast.success(`Christmas ${year} created. Make it active when you’re ready to invite guests.`);
      onView(year);
    },
    onError: (e) => toast.error(e.message.includes("already exists") ? "That year already exists." : "Could not create the new year."),
  });
  const activateMutation = useMutation({
    mutationFn: (eventId: string) => activate({ data: { eventId } }),
    onSuccess: async () => {
      await refresh();
      toast.success("Guests now see that year.");
    },
    onError: () => toast.error("Could not switch the active year."),
  });

  return (
    <div className="grid gap-8">
      <section>
        <h2 className="font-display text-3xl">Years</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Every RSVP, dish, song request and champion stays with its own year.
        </p>
        <ul className="mt-4 grid gap-3">
          {events.map((e) => (
            <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-md border bg-card p-4">
              <div>
                <p className="font-display text-2xl">Christmas {e.year}</p>
                <p className="text-sm text-muted-foreground">
                  {e.is_active ? "Active: this is what guests see" : "Not active"}
                  {e.id === viewing.id ? " · viewing now" : ""}
                </p>
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                {e.id !== viewing.id ? (
                  <Button variant="outline" size="sm" onClick={() => onView(e.year)}>
                    View
                  </Button>
                ) : null}
                {!e.is_active ? (
                  <Button size="sm" disabled={activateMutation.isPending} onClick={() => activateMutation.mutate(e.id)}>
                    Make active
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <form
        className="grid gap-4"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          createMutation.mutate();
        }}
      >
        <h2 className="font-display text-3xl">Start a new year</h2>
        <p className="text-sm text-muted-foreground">
          Copies the settings from Christmas {viewing.year} (times, address, messages, trivia details,
          invitation code and images) into a new year with an empty guest list. Nothing from earlier
          years is changed.
        </p>
        <div>
          <Label htmlFor="new-year">Year</Label>
          <Input
            id="new-year"
            type="number"
            className="mt-2 sm:max-w-40"
            value={year}
            min={2024}
            onChange={(e) => setYear(Number(e.target.value))}
          />
        </div>
        <Button type="submit" className="sm:w-fit" disabled={createMutation.isPending}>
          {createMutation.isPending ? "Creating…" : `Create Christmas ${year}`}
        </Button>
      </form>
    </div>
  );
}
