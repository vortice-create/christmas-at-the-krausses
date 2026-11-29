import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { selectClass, type DishRow, type EventRow, type HouseholdRow } from "@/lib/host-data";
import { hostCreateEditLink } from "@/lib/host.functions";
import { ATTENDANCE, ATTENDANCE_LABEL, attendanceTotals, rsvpSchema, type Attendance } from "@/lib/rsvp";

function csvCell(value: string | number | null) {
  const text = value === null ? "" : String(value);
  // Leading =, +, - or @ would be run as a formula by spreadsheet apps.
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border bg-card p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-4xl">{value}</p>
    </div>
  );
}

function EditHousehold({
  household,
  dishCount,
  onClose,
  onChanged,
}: {
  household: HouseholdRow;
  dishCount: number;
  onClose: () => void;
  onChanged: () => Promise<unknown>;
}) {
  const createLink = useServerFn(hostCreateEditLink);
  const [householdName, setHouseholdName] = useState(household.household_name);
  const [contactName, setContactName] = useState(household.contact_name);
  const [status, setStatus] = useState(household.status as Attendance);
  const [adults, setAdults] = useState(household.adults);
  const [children, setChildren] = useState(household.children);
  const [email, setEmail] = useState(household.email ?? "");
  const [note, setNote] = useState(household.private_note ?? "");
  const [error, setError] = useState<string>();
  const [link, setLink] = useState<string>();

  const save = useMutation({
    mutationFn: async () => {
      const parsed = rsvpSchema.safeParse({
        householdName,
        contactName,
        status,
        adults: status === "declined" ? 0 : adults,
        children: status === "declined" ? 0 : children,
        email,
        note,
      });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Please check the form.");
      const v = parsed.data;
      const { error: err } = await supabase
        .from("households")
        .update({
          household_name: v.householdName,
          contact_name: v.contactName,
          status: v.status,
          adults: v.adults,
          children: v.children,
          email: v.email || null,
          private_note: v.note || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", household.id);
      if (err) throw new Error("Could not save. Please try again.");
    },
    onSuccess: async () => {
      await onChanged();
      toast.success("RSVP saved.");
      onClose();
    },
    onError: (e) => setError(e.message),
  });

  const newLink = useMutation({
    mutationFn: () => createLink({ data: { householdId: household.id } }),
    onSuccess: async (result) => {
      setLink(`${window.location.origin}/edit/${result.token}`);
      await onChanged();
    },
    onError: () => toast.error("Could not create a new link."),
  });

  const revoke = useMutation({
    mutationFn: async () => {
      const { error: err } = await supabase
        .from("households")
        .update({ token_revoked: true })
        .eq("id", household.id);
      if (err) throw err;
    },
    onSuccess: async () => {
      setLink(undefined);
      await onChanged();
      toast.success("Edit access turned off for this household.");
    },
    onError: () => toast.error("Could not turn off the link."),
  });

  const removeDishes = useMutation({
    mutationFn: async () => {
      const { error: err } = await supabase.from("dishes").delete().eq("household_id", household.id);
      if (err) throw err;
    },
    onSuccess: async () => {
      await onChanged();
      toast.success("Dishes removed from the list.");
    },
    onError: () => toast.error("Could not remove the dishes."),
  });

  const remove = useMutation({
    mutationFn: async () => {
      const { error: err } = await supabase.from("households").delete().eq("id", household.id);
      if (err) throw err;
    },
    onSuccess: async () => {
      await onChanged();
      toast.success("Household removed.");
      onClose();
    },
    onError: () => toast.error("Could not remove the household."),
  });

  return (
    <DialogContent className="max-h-[90dvh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="font-display text-2xl">Edit {household.household_name}</DialogTitle>
        <DialogDescription>Changes here update what the household sees.</DialogDescription>
      </DialogHeader>
      <form
        className="grid gap-4"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          setError(undefined);
          save.mutate();
        }}
      >
        <div>
          <Label htmlFor="h-name">Household name</Label>
          <Input id="h-name" className="mt-2" value={householdName} onChange={(e) => setHouseholdName(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="h-contact">Primary contact</Label>
          <Input id="h-contact" className="mt-2" value={contactName} onChange={(e) => setContactName(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="h-status">Attendance</Label>
          <select
            id="h-status"
            className={`mt-2 ${selectClass}`}
            value={status}
            onChange={(e) => setStatus(e.target.value as Attendance)}
          >
            {ATTENDANCE.map((a) => (
              <option key={a} value={a}>
                {ATTENDANCE_LABEL[a]}
              </option>
            ))}
          </select>
        </div>
        {status !== "declined" ? (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="h-adults">Adults</Label>
              <Input id="h-adults" type="number" min={0} className="mt-2" value={adults} onChange={(e) => setAdults(Number(e.target.value))} />
            </div>
            <div>
              <Label htmlFor="h-children">Children</Label>
              <Input id="h-children" type="number" min={0} className="mt-2" value={children} onChange={(e) => setChildren(Number(e.target.value))} />
            </div>
          </div>
        ) : null}
        <div>
          <Label htmlFor="h-email">Email (private)</Label>
          <Input id="h-email" type="email" className="mt-2" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="h-note">Dietary or private note</Label>
          <Textarea id="h-note" rows={3} className="mt-2" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        {error ? (
          <p role="alert" className="text-sm font-medium">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save RSVP"}
        </Button>
      </form>

      {status === "declined" && dishCount > 0 ? (
        <div className="rounded-md border border-gold bg-wine p-4 text-sm">
          <p>
            This household can’t make it but still has {dishCount} {dishCount === 1 ? "dish" : "dishes"} on
            the food list.
          </p>
          <Button size="sm" className="mt-3" disabled={removeDishes.isPending} onClick={() => removeDishes.mutate()}>
            Remove their dishes
          </Button>
        </div>
      ) : null}

      <div className="grid gap-3 border-t pt-4 text-sm">
        <p className="font-medium">Edit link</p>
        <p className="text-muted-foreground">
          {household.token_revoked
            ? "Edit access is turned off. Create a new link to restore it."
            : "If this family lost their link, create a new one and send it to them. The old link stops working."}
        </p>
        {link ? (
          <input
            readOnly
            value={link}
            aria-label="New edit link"
            onFocus={(e) => e.currentTarget.select()}
            className="h-11 rounded-md border border-input bg-background/50 px-3 text-sm"
          />
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" disabled={newLink.isPending} onClick={() => newLink.mutate()}>
            Create new edit link
          </Button>
          {!household.token_revoked ? (
            <Button type="button" variant="outline" size="sm" disabled={revoke.isPending} onClick={() => revoke.mutate()}>
              Turn off edit access
            </Button>
          ) : null}
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={remove.isPending}
            onClick={() => {
              if (window.confirm(`Remove ${household.household_name} and everything they added?`)) remove.mutate();
            }}
          >
            Remove household
          </Button>
        </div>
      </div>
    </DialogContent>
  );
}

export function HostGuests({
  event,
  households,
  dishes,
}: {
  event: EventRow;
  households: HouseholdRow[];
  dishes: DishRow[];
}) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<HouseholdRow | null>(null);
  const totals = attendanceTotals(households);
  const dishCount = (id: string) => dishes.filter((d) => d.household_id === id).length;
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["host", "event", event.id] });

  function download() {
    const header = ["Household", "Contact", "Attendance", "Adults", "Children", "Email", "Private note", "Dishes"];
    const rows = households.map((h) =>
      [
        h.household_name,
        h.contact_name,
        ATTENDANCE_LABEL[h.status as Attendance] ?? h.status,
        h.adults,
        h.children,
        h.email,
        h.private_note,
        dishes
          .filter((d) => d.household_id === h.id)
          .map((d) => d.name)
          .join("; "),
      ]
        .map(csvCell)
        .join(","),
    );
    const blob = new Blob([`\uFEFF${[header.map(csvCell).join(","), ...rows].join("\r\n")}`], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `christmas-${event.year}-guest-list.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid gap-8">
      <div>
        <h2 className="font-display text-3xl">Confirmed</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3" data-testid="confirmed-totals">
          <Stat label="Households" value={totals.attending.households} />
          <Stat label="Adults" value={totals.attending.adults} />
          <Stat label="Children" value={totals.attending.children} />
        </div>
        <p className="mt-3 text-sm text-muted-foreground" data-testid="other-totals">
          Still figuring it out: {totals.tentative.households}{" "}
          {totals.tentative.households === 1 ? "household" : "households"} (possibly{" "}
          {totals.tentative.adults} adults, {totals.tentative.children} children, not counted above).
          Can’t make it: {totals.declined.households}.
        </p>
      </div>

      <div className="flex justify-end">
        <Button variant="outline" onClick={download} disabled={households.length === 0}>
          <Download /> Download guest list
        </Button>
      </div>

      {households.length === 0 ? (
        <p className="rounded-md border border-dashed p-8 text-center text-muted-foreground">
          No RSVPs yet.
        </p>
      ) : (
        ATTENDANCE.map((status) => {
          const group = households.filter((h) => h.status === status);
          if (group.length === 0) return null;
          return (
            <section key={status}>
              <h3 className="eyebrow text-gold">
                {ATTENDANCE_LABEL[status]} ({group.length})
              </h3>
              <ul className="mt-3 grid gap-3">
                {group.map((h) => (
                  <li key={h.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-md border bg-card p-4">
                    <div className="min-w-0 text-sm">
                      <p className="font-display text-2xl leading-tight wrap-break-word">{h.household_name}</p>
                      <p className="text-muted-foreground">
                        {h.contact_name}
                        {status !== "declined"
                          ? ` · ${h.adults} ${h.adults === 1 ? "adult" : "adults"}, ${h.children} ${h.children === 1 ? "child" : "children"}`
                          : ""}
                      </p>
                      {h.email ? <p className="mt-1 break-all">{h.email}</p> : null}
                      {h.private_note ? <p className="mt-1 italic">Note: {h.private_note}</p> : null}
                      {h.token_revoked ? <p className="mt-1 text-muted-foreground">Edit access turned off</p> : null}
                      {status === "declined" && dishCount(h.id) > 0 ? (
                        <p className="mt-2 rounded-sm border border-gold bg-wine px-2 py-1">
                          Still listed for {dishCount(h.id)} {dishCount(h.id) === 1 ? "dish" : "dishes"}
                        </p>
                      ) : null}
                    </div>
                    <Button variant="outline" size="sm" onClick={() => setEditing(h)}>
                      Edit
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        {editing ? (
          <EditHousehold
            key={editing.id}
            household={editing}
            dishCount={dishCount(editing.id)}
            onClose={() => setEditing(null)}
            onChanged={refresh}
          />
        ) : null}
      </Dialog>
    </div>
  );
}
