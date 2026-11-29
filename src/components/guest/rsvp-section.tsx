import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { createEditLink, forgetHousehold } from "@/lib/guest.functions";
import { GUEST_STATE_KEY } from "@/lib/guest-query";
import type { OwnHousehold } from "@/lib/guest-types";
import { formatEventDate } from "@/lib/event-time";
import type { Attendance } from "@/lib/rsvp";

import { Section, SectionHeading } from "./ornaments";
import { RsvpForm } from "./rsvp-form";

const CONFIRMATION: Record<Attendance, string> = {
  attending: "You’re on the list! We can’t wait to celebrate with you.",
  tentative: "Thanks for letting us know. Update your RSVP whenever your plans are settled.",
  declined: "We’ll miss you this Christmas. Thank you for letting us know.",
};

const paperButton =
  "border-paper-foreground/40 text-paper-foreground hover:bg-paper-foreground/10 hover:text-paper-foreground";

function headcount(h: OwnHousehold) {
  const parts = [
    `${h.adults} ${h.adults === 1 ? "adult" : "adults"}`,
    `${h.children} ${h.children === 1 ? "child" : "children"}`,
  ];
  return parts.join(", ");
}

export function EditLinkBox({ token }: { token: string }) {
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}/edit/${token}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Edit link copied.");
    } catch {
      toast.message("Select the link and copy it to save it.");
    }
  }

  return (
    <div className="mt-6 rounded-sm border border-paper-foreground/20 bg-paper-foreground/5 p-4 text-left">
      <p className="text-sm font-semibold">Your private edit link</p>
      <p className="mt-1 text-sm text-paper-muted">
        Save this link to change your RSVP or dishes later, from any device. Anyone who has it can
        edit your household’s response, so keep it to your family.
      </p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          readOnly
          value={url}
          aria-label="Private edit link"
          onFocus={(e) => e.currentTarget.select()}
          className="h-11 min-w-0 flex-1 rounded-md border border-paper-foreground/30 bg-paper px-3 text-sm text-paper-foreground"
        />
        <Button type="button" onClick={copy} className="shrink-0">
          {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy link"}
        </Button>
      </div>
    </div>
  );
}

export function RsvpSection({
  household,
  rsvpDeadline,
  onAddDish,
}: {
  household: OwnHousehold | null;
  rsvpDeadline: string | null;
  onAddDish: () => void;
}) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [editToken, setEditToken] = useState<string | null>(null);
  const newLink = useServerFn(createEditLink);
  const forget = useServerFn(forgetHousehold);

  const linkMutation = useMutation({
    mutationFn: () => newLink(),
    onSuccess: (result) => setEditToken(result.token),
    onError: () => toast.error("We couldn’t create a new link. Please try again."),
  });
  const forgetMutation = useMutation({
    mutationFn: () => forget(),
    onSuccess: async () => {
      setEditToken(null);
      await queryClient.invalidateQueries({ queryKey: GUEST_STATE_KEY });
    },
    onError: () => toast.error("Something went wrong. Please try again."),
  });

  const showForm = !household || editing;

  return (
    <Section id="rsvp" className="bg-card/40">
      <SectionHeading
        eyebrow="RSVP"
        title="Who’s joining us?"
        lead="Let us know who’s coming from your family so we can save everyone a seat."
      />
      {rsvpDeadline ? (
        <p className="-mt-4 mb-8 text-center text-sm text-muted-foreground">
          Kindly reply by {formatEventDate(rsvpDeadline)}.
        </p>
      ) : null}

      {showForm ? (
        <div className="mx-auto max-w-2xl rounded-md border bg-card p-6 shadow-xl sm:p-8">
          <RsvpForm
            key={household ? "edit" : "new"}
            idPrefix="rsvp"
            initial={household}
            submitLabel={household ? "Save changes" : "Send our RSVP"}
            onSaved={(result) => {
              setEditing(false);
              if (result.editToken) setEditToken(result.editToken);
            }}
            onCancel={household ? () => setEditing(false) : undefined}
          />
        </div>
      ) : (
        <div
          className="mx-auto max-w-2xl rounded-sm border border-gold/60 bg-paper p-1.5 text-paper-foreground shadow-2xl"
          data-testid="rsvp-confirmation"
        >
          <div className="rounded-sm border border-paper-foreground/15 px-6 py-8 text-center sm:px-10">
            <p role="status" className="font-display text-3xl leading-snug text-balance">
              {CONFIRMATION[household.status]}
            </p>
            <p className="mt-4 text-sm text-paper-muted">
              {household.householdName}
              {household.status !== "declined" ? ` · ${headcount(household)}` : ""}
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              {household.status !== "declined" ? (
                <Button type="button" onClick={onAddDish}>
                  Add what we’re bringing
                </Button>
              ) : null}
              <Button
                type="button"
                variant="outline"
                className={paperButton}
                onClick={() => setEditing(true)}
              >
                Edit our RSVP
              </Button>
            </div>

            {editToken ? (
              <EditLinkBox token={editToken} />
            ) : (
              <div className="mt-6 border-t border-paper-foreground/15 pt-5 text-sm text-paper-muted">
                <p>Need to make changes from another device?</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={`mt-3 ${paperButton}`}
                  disabled={linkMutation.isPending}
                  onClick={() => linkMutation.mutate()}
                >
                  {linkMutation.isPending ? "Creating…" : "Get a new edit link"}
                </Button>
                <p className="mt-2 text-xs">A new link replaces any link you saved before.</p>
              </div>
            )}

            <button
              type="button"
              className="mt-5 text-xs text-paper-muted underline underline-offset-4"
              disabled={forgetMutation.isPending}
              onClick={() => forgetMutation.mutate()}
            >
              Not {household.householdName}? Switch household on this device
            </button>
          </div>
        </div>
      )}
    </Section>
  );
}
