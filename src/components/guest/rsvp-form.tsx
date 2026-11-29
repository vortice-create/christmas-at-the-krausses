import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Minus, Plus } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveRsvp } from "@/lib/guest.functions";
import { GUEST_STATE_KEY } from "@/lib/guest-query";
import type { OwnHousehold } from "@/lib/guest-types";
import {
  ATTENDANCE,
  ATTENDANCE_LABEL,
  rsvpSchema,
  type Attendance,
  type RsvpInput,
} from "@/lib/rsvp";
import { cn } from "@/lib/utils";

import { FieldError } from "./ornaments";

export interface RsvpSaved {
  created: boolean;
  editToken: string | null;
  status: Attendance;
}

function Counter({
  id,
  label,
  value,
  onChange,
  describedBy,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (n: number) => void;
  describedBy?: string | undefined;
}) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <div className="mt-2 flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={`One fewer: ${label}`}
          onClick={() => onChange(Math.max(0, value - 1))}
          disabled={value <= 0}
        >
          <Minus />
        </Button>
        <Input
          id={id}
          type="number"
          inputMode="numeric"
          min={0}
          max={50}
          step={1}
          value={Number.isNaN(value) ? "" : value}
          onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
          aria-describedby={describedBy}
          className="w-20 text-center"
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={`One more: ${label}`}
          onClick={() => onChange(Math.min(50, value + 1))}
        >
          <Plus />
        </Button>
      </div>
    </div>
  );
}

export function RsvpForm({
  idPrefix,
  initial,
  compact = false,
  submitLabel,
  onSaved,
  onCancel,
}: {
  idPrefix: string;
  initial: OwnHousehold | null;
  /** Short version used when a guest starts from the food list: no declined option or extras. */
  compact?: boolean;
  submitLabel: string;
  onSaved: (result: RsvpSaved) => void;
  onCancel?: (() => void) | undefined;
}) {
  const queryClient = useQueryClient();
  const save = useServerFn(saveRsvp);
  const submissionKey = useRef<string | null>(null);

  const [householdName, setHouseholdName] = useState(initial?.householdName ?? "");
  const [contactName, setContactName] = useState(initial?.contactName ?? "");
  const [status, setStatus] = useState<Attendance | null>(
    initial?.status ?? (compact ? "attending" : null),
  );
  const [adults, setAdults] = useState(initial?.adults ?? 0);
  const [children, setChildren] = useState(initial?.children ?? 0);
  const [email, setEmail] = useState(initial?.email ?? "");
  const [note, setNote] = useState(initial?.note ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [releasePrompt, setReleasePrompt] = useState<number | null>(null);

  const mutation = useMutation({
    mutationFn: (vars: RsvpInput & { submissionKey: string; releaseDishes?: boolean }) =>
      save({ data: vars }),
    onSuccess: async (result, vars) => {
      if (result.status === "confirm_release") {
        setReleasePrompt(result.dishCount);
        return;
      }
      setReleasePrompt(null);
      submissionKey.current = null;
      await queryClient.invalidateQueries({ queryKey: GUEST_STATE_KEY });
      onSaved({ created: result.created, editToken: result.editToken, status: vars.status });
    },
    onError: () => toast.error("We couldn’t save your RSVP. Please try again."),
  });

  function submit(releaseDishes?: boolean) {
    if (mutation.isPending) return;
    if (!status) {
      setErrors({ status: "Please choose one of the options." });
      return;
    }
    const parsed = rsvpSchema.safeParse({
      householdName,
      contactName,
      status,
      adults: status === "declined" ? 0 : adults,
      children: status === "declined" ? 0 : children,
      email,
      note,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        next[key] ??= issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    // One key per attempt, reused on retries, so a double tap cannot create two households.
    submissionKey.current ??= crypto.randomUUID();
    mutation.mutate({
      ...parsed.data,
      submissionKey: submissionKey.current,
      ...(releaseDishes === undefined ? {} : { releaseDishes }),
    });
  }

  const options = compact ? ATTENDANCE.filter((a) => a !== "declined") : ATTENDANCE;
  const p = idPrefix;

  return (
    <>
      <form
        noValidate
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          submit();
        }}
        className="grid gap-6"
      >
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <Label htmlFor={`${p}-household`}>Household or family name</Label>
            <Input
              id={`${p}-household`}
              value={householdName}
              onChange={(e) => setHouseholdName(e.target.value)}
              autoComplete="off"
              maxLength={80}
              aria-invalid={!!errors["householdName"]}
              aria-describedby={errors["householdName"] ? `${p}-household-error` : undefined}
              className="mt-2"
            />
            <FieldError id={`${p}-household-error`} message={errors["householdName"]} />
          </div>
          <div>
            <Label htmlFor={`${p}-contact`}>Primary contact name</Label>
            <Input
              id={`${p}-contact`}
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              autoComplete="name"
              maxLength={80}
              aria-invalid={!!errors["contactName"]}
              aria-describedby={errors["contactName"] ? `${p}-contact-error` : undefined}
              className="mt-2"
            />
            <FieldError id={`${p}-contact-error`} message={errors["contactName"]} />
          </div>
        </div>

        <fieldset aria-describedby={errors["status"] ? `${p}-status-error` : undefined}>
          <legend className="text-sm font-medium">Will you be joining us?</legend>
          <div className={cn("mt-2 grid gap-2", compact ? "sm:grid-cols-2" : "sm:grid-cols-3")}>
            {options.map((option) => (
              <label
                key={option}
                className={cn(
                  "flex min-h-12 cursor-pointer items-center gap-3 rounded-md border px-4 py-3 text-sm font-medium transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
                  status === option
                    ? "border-gold bg-primary text-primary-foreground"
                    : "border-input bg-background/50 hover:bg-accent",
                )}
              >
                <input
                  type="radio"
                  name={`${p}-status`}
                  value={option}
                  checked={status === option}
                  onChange={() => setStatus(option)}
                  className="size-4 accent-(--gold)"
                />
                {ATTENDANCE_LABEL[option]}
              </label>
            ))}
          </div>
          <FieldError id={`${p}-status-error`} message={errors["status"]} />
        </fieldset>

        {status && status !== "declined" ? (
          <div>
            <div className="flex flex-wrap gap-6">
              <Counter
                id={`${p}-adults`}
                label="Adults"
                value={adults}
                onChange={setAdults}
                describedBy={errors["adults"] ? `${p}-count-error` : undefined}
              />
              <Counter id={`${p}-children`} label="Children" value={children} onChange={setChildren} />
            </div>
            {status === "tentative" ? (
              <p className="mt-2 text-sm text-muted-foreground">
                A best guess is fine. It won’t be counted as confirmed.
              </p>
            ) : null}
            <FieldError id={`${p}-count-error`} message={errors["adults"] ?? errors["children"]} />
          </div>
        ) : null}

        {!compact ? (
          <>
            <div>
              <Label htmlFor={`${p}-email`}>Contact email (optional)</Label>
              <Input
                id={`${p}-email`}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                maxLength={200}
                aria-invalid={!!errors["email"]}
                aria-describedby={`${p}-email-hint${errors["email"] ? ` ${p}-email-error` : ""}`}
                className="mt-2"
              />
              <p id={`${p}-email-hint`} className="mt-1.5 text-sm text-muted-foreground">
                Private. Only the hosts can see it.
              </p>
              <FieldError id={`${p}-email-error`} message={errors["email"]} />
            </div>
            <div>
              <Label htmlFor={`${p}-note`}>
                {status === "declined"
                  ? "A note to the hosts (optional)"
                  : "Dietary requirements or a note to the hosts (optional)"}
              </Label>
              <Textarea
                id={`${p}-note`}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={1000}
                rows={3}
                aria-describedby={`${p}-note-hint`}
                className="mt-2"
              />
              <p id={`${p}-note-hint`} className="mt-1.5 text-sm text-muted-foreground">
                Private. Only the hosts can see this, never other guests.
              </p>
            </div>
          </>
        ) : null}

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button type="submit" size="lg" disabled={mutation.isPending}>
            {mutation.isPending ? "Saving…" : submitLabel}
          </Button>
          {onCancel ? (
            <Button type="button" variant="outline" size="lg" onClick={onCancel}>
              Cancel
            </Button>
          ) : null}
        </div>
      </form>

      <AlertDialog
        open={releasePrompt !== null}
        onOpenChange={(open) => {
          if (!open) setReleasePrompt(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-2xl">
              What about the food you signed up for?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Your household has {releasePrompt} {releasePrompt === 1 ? "dish" : "dishes"} on the
              list. Should we take {releasePrompt === 1 ? "it" : "them"} off so someone else can
              cover {releasePrompt === 1 ? "it" : "them"}?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:space-x-0">
            <AlertDialogCancel disabled={mutation.isPending}>Go back</AlertDialogCancel>
            <Button
              type="button"
              variant="outline"
              disabled={mutation.isPending}
              onClick={() => submit(false)}
            >
              Keep them on the list
            </Button>
            <Button type="button" disabled={mutation.isPending} onClick={() => submit(true)}>
              Release our dishes
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
