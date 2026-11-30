import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Pencil, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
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
import { findDishMatch, normalizeDishName } from "@/lib/dish-match";
import { deleteDish, saveDish } from "@/lib/guest.functions";
import { GUEST_STATE_KEY } from "@/lib/guest-query";
import type { DishCategory, DishDTO, OwnHousehold } from "@/lib/guest-types";
import { cn } from "@/lib/utils";

import { FieldError, Section, SectionHeading } from "./ornaments";
import { RsvpForm } from "./rsvp-form";

export type FoodFilter = "all" | DishCategory;

const CATEGORY_LABEL: Record<DishCategory, string> = { appetizer: "Appetizer", dessert: "Dessert" };
const FILTERS: ReadonlyArray<{ value: FoodFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "appetizer", label: "Appetizers" },
  { value: "dessert", label: "Desserts" },
];

function parseTags(raw: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const part of raw.split(",")) {
    const tag = part.trim().slice(0, 30);
    if (tag && !seen.has(tag.toLowerCase())) {
      seen.add(tag.toLowerCase());
      tags.push(tag);
    }
  }
  return tags.slice(0, 8);
}

interface Warning {
  kind: "exact" | "similar";
  household: string;
  dish: string;
}

function DishCard({
  dish,
  onEdit,
  onRemove,
  removing,
}: {
  dish: DishDTO;
  onEdit: () => void;
  onRemove: () => void;
  removing: boolean;
}) {
  return (
    <li className="flex flex-col rounded-md border bg-card p-5">
      <p className="eyebrow text-gold">{CATEGORY_LABEL[dish.category]}</p>
      <h3 className="mt-2 font-display text-2xl leading-tight wrap-break-word">{dish.name}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{dish.household}</p>
      {dish.quantity ? <p className="mt-3 text-sm">Serves: {dish.quantity}</p> : null}
      {dish.tags.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Ingredient and allergen tags">
          {dish.tags.map((tag) => (
            <li key={tag} className="rounded-full border px-2.5 py-0.5 text-xs">
              {tag}
            </li>
          ))}
        </ul>
      ) : null}
      {dish.note ? <p className="mt-3 text-sm italic text-muted-foreground">“{dish.note}”</p> : null}
      {dish.mine ? (
        <div className="mt-4 flex gap-2 border-t pt-4">
          <Button type="button" variant="outline" size="sm" onClick={onEdit}>
            <Pencil /> Edit
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onRemove} disabled={removing}>
            <Trash2 /> Remove
          </Button>
        </div>
      ) : null}
    </li>
  );
}

export function FoodSection({
  dishes,
  household,
  filter,
  onFilterChange,
  focusSignal,
}: {
  dishes: DishDTO[];
  household: OwnHousehold | null;
  filter: FoodFilter;
  onFilterChange: (filter: FoodFilter) => void;
  /** Changes when another part of the page asks to jump straight to the dish form. */
  focusSignal: number;
}) {
  const queryClient = useQueryClient();
  const save = useServerFn(saveDish);
  const remove = useServerFn(deleteDish);
  const formRef = useRef<HTMLFormElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const submissionKey = useRef<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [category, setCategory] = useState<DishCategory>("dessert");
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [tagText, setTagText] = useState("");
  const [note, setNote] = useState("");
  const [nameError, setNameError] = useState<string>();
  // The normalized name the guest has explicitly agreed to double up on.
  const [confirmedFor, setConfirmedFor] = useState<string | null>(null);
  const [serverWarning, setServerWarning] = useState<Warning | null>(null);
  const [rsvpOpen, setRsvpOpen] = useState(false);

  useEffect(() => {
    if (focusSignal > 0) {
      formRef.current?.scrollIntoView({ block: "center" });
      nameRef.current?.focus({ preventScroll: true });
    }
  }, [focusSignal]);

  const normalized = normalizeDishName(name);
  const liveMatch = useMemo(
    () => (normalized ? findDishMatch(name, category, dishes, editingId) : null),
    [name, normalized, category, dishes, editingId],
  );
  const warning: Warning | null = liveMatch
    ? { kind: liveMatch.kind, household: liveMatch.dish.household, dish: liveMatch.dish.name }
    : serverWarning;
  const confirmed = confirmedFor !== null && confirmedFor === normalized;
  const visible = dishes.filter((d) => filter === "all" || d.category === filter);
  const declined = household?.status === "declined";

  function resetForm() {
    setEditingId(null);
    setName("");
    setQuantity("");
    setTagText("");
    setNote("");
    setNameError(undefined);
    setConfirmedFor(null);
    setServerWarning(null);
    submissionKey.current = null;
  }

  const saveMutation = useMutation({
    mutationFn: (confirmDuplicate: boolean) => {
      submissionKey.current ??= crypto.randomUUID();
      return save({
        data: {
          id: editingId,
          category,
          name,
          quantity,
          tags: parseTags(tagText),
          note,
          confirmDuplicate,
          submissionKey: submissionKey.current,
        },
      });
    },
    onSuccess: async (result) => {
      if (result.status === "duplicate") {
        // Someone claimed it moments ago: show the warning and keep everything the guest typed.
        setServerWarning({ kind: result.kind, household: result.household, dish: result.dish });
        setConfirmedFor(null);
        await queryClient.invalidateQueries({ queryKey: GUEST_STATE_KEY });
        return;
      }
      if (result.status === "not_attending") {
        toast.error("Your household is marked as not attending. Update your RSVP to add a dish.");
        return;
      }
      const wasEditing = editingId !== null;
      resetForm();
      await queryClient.invalidateQueries({ queryKey: GUEST_STATE_KEY });
      toast.success(wasEditing ? "Your dish was updated." : "It’s on the list. Thank you!");
    },
    onError: () => toast.error("We couldn’t save your dish. Please try again."),
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: async (_result, id) => {
      if (editingId === id) resetForm();
      await queryClient.invalidateQueries({ queryKey: GUEST_STATE_KEY });
      toast.success("Removed from the list.");
    },
    onError: () => toast.error("We couldn’t remove that dish. Please try again."),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (saveMutation.isPending) return;
    if (!normalized) {
      setNameError("Please tell us what you’re bringing.");
      nameRef.current?.focus();
      return;
    }
    setNameError(undefined);
    if (category === "dessert" && warning && !confirmed) {
      setNameError("Choose one of the options above before adding this dessert.");
      return;
    }
    if (!household) {
      setRsvpOpen(true);
      return;
    }
    saveMutation.mutate(confirmed);
  }

  function startEdit(dish: DishDTO) {
    setEditingId(dish.id);
    setCategory(dish.category);
    setName(dish.name);
    setQuantity(dish.quantity ?? "");
    setTagText(dish.tags.join(", "));
    setNote(dish.note ?? "");
    setNameError(undefined);
    setConfirmedFor(null);
    setServerWarning(null);
    submissionKey.current = null;
    formRef.current?.scrollIntoView({ block: "center" });
  }

  return (
    <Section id="food">
      <SectionHeading
        eyebrow="What to Bring"
        title="What’s coming to the table?"
        lead={"Bringing an appetizer or something sweet? \nAdd it here so everyone can see what’s covered."}
      />

      <div role="group" aria-label="Filter the food list" className="mb-6 flex justify-center gap-2">
        {FILTERS.map((f) => (
          <Button
            key={f.value}
            type="button"
            size="sm"
            variant={filter === f.value ? "default" : "outline"}
            aria-pressed={filter === f.value}
            onClick={() => onFilterChange(f.value)}
          >
            {f.label}
          </Button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p
          data-testid="food-empty"
          className="mx-auto max-w-md rounded-md border border-dashed px-6 py-10 text-center font-display text-2xl italic text-muted-foreground"
        >
          {dishes.length === 0
            ? "Be the first to add something delicious."
            : filter === "appetizer"
              ? "No appetizers yet. Be the first to add one."
              : "No desserts yet. Be the first to add one."}
        </p>
      ) : (
        <ul data-testid="food-list" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((dish) => (
            <DishCard
              key={dish.id}
              dish={dish}
              onEdit={() => startEdit(dish)}
              onRemove={() => removeMutation.mutate(dish.id)}
              removing={removeMutation.isPending}
            />
          ))}
        </ul>
      )}

      <div className="mx-auto mt-12 max-w-2xl rounded-md border bg-card p-6 shadow-xl sm:p-8">
        <h3 className="font-display text-3xl">
          {editingId ? "Edit your dish" : "Add what you’re bringing"}
        </h3>
        {declined ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Your household is marked as not attending. If your plans change, update your RSVP above
            and you can add a dish here.
          </p>
        ) : (
          <form ref={formRef} noValidate onSubmit={submit} className="mt-6 grid gap-6">
            <fieldset>
              <legend className="text-sm font-medium">Category</legend>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(["appetizer", "dessert"] as const).map((option) => (
                  <label
                    key={option}
                    className={cn(
                      "flex min-h-12 cursor-pointer items-center gap-3 rounded-md border px-4 py-3 text-sm font-medium transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
                      category === option
                        ? "border-gold bg-primary text-primary-foreground"
                        : "border-input bg-background/50 hover:bg-accent",
                    )}
                  >
                    <input
                      type="radio"
                      name="dish-category"
                      value={option}
                      checked={category === option}
                      onChange={() => {
                        setCategory(option);
                        setServerWarning(null);
                      }}
                      className="size-4 accent-(--gold)"
                    />
                    {CATEGORY_LABEL[option]}
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              <Label htmlFor="dish-name">Dish name</Label>
              <Input
                id="dish-name"
                ref={nameRef}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setServerWarning(null);
                  setNameError(undefined);
                }}
                maxLength={80}
                autoComplete="off"
                aria-invalid={!!nameError}
                aria-describedby={`dish-match${nameError ? " dish-name-error" : ""}`}
                className="mt-2"
              />
              <div id="dish-match" aria-live="polite">
                {warning && category === "dessert" ? (
                  <div
                    data-testid="duplicate-warning"
                    className="mt-3 rounded-md border border-gold bg-wine p-4"
                  >
                    <p className="text-sm font-medium leading-relaxed">
                      {warning.kind === "exact"
                        ? `Looks like ${warning.household} is already bringing ${warning.dish}. Want to bring something different, or double up?`
                        : `This looks similar: ${warning.household} is already bringing ${warning.dish}. Want to bring something different, or double up?`}
                    </p>
                    {confirmed ? (
                      <p className="mt-2 text-sm text-muted-foreground">
                        Doubling up it is. Add it to the list when you’re ready.
                      </p>
                    ) : (
                      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            nameRef.current?.focus();
                            nameRef.current?.select();
                          }}
                        >
                          Choose another dessert
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            setConfirmedFor(normalized);
                            setNameError(undefined);
                          }}
                        >
                          Bring it anyway
                        </Button>
                      </div>
                    )}
                  </div>
                ) : null}
                {liveMatch && category === "appetizer" ? (
                  <p className="mt-2 text-sm text-muted-foreground">
                    Good to know: {liveMatch.dish.household} is already bringing{" "}
                    {liveMatch.dish.name}.
                  </p>
                ) : null}
              </div>
              <FieldError id="dish-name-error" message={nameError} />
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <Label htmlFor="dish-quantity">How many it serves (optional)</Label>
                <Input
                  id="dish-quantity"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  maxLength={60}
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="dish-tags">Ingredient or allergen tags (optional)</Label>
                <Input
                  id="dish-tags"
                  value={tagText}
                  onChange={(e) => setTagText(e.target.value)}
                  maxLength={200}
                  aria-describedby="dish-tags-hint"
                  className="mt-2"
                />
                <p id="dish-tags-hint" className="mt-1.5 text-sm text-muted-foreground">
                  Separate with commas, such as: contains nuts, gluten-free
                </p>
              </div>
            </div>

            <div>
              <Label htmlFor="dish-note">Serving note (optional)</Label>
              <Input
                id="dish-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={200}
                aria-describedby="dish-note-hint"
                className="mt-2"
              />
              <p id="dish-note-hint" className="mt-1.5 text-sm text-muted-foreground">
                Such as “Needs oven space.” Everyone on the list can see this.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button type="submit" size="lg" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Saving…" : editingId ? "Save changes" : "Add to the list"}
              </Button>
              {editingId ? (
                <Button type="button" variant="outline" size="lg" onClick={resetForm}>
                  Cancel
                </Button>
              ) : null}
            </div>
          </form>
        )}
      </div>

      <details className="mx-auto mt-8 max-w-2xl rounded-md border border-dashed px-5 py-4 text-sm">
        <summary className="cursor-pointer font-medium">Need an idea? (Suggestions only)</summary>
        <p className="mt-3 text-muted-foreground">
          These are just ideas. Nobody has signed up for them, and they are not on the list above.
        </p>
        <p className="mt-2 text-muted-foreground">
          Appetizers: cheese board, spinach dip, stuffed mushrooms. Desserts: sugar cookies, pecan
          pie, peppermint bark.
        </p>
      </details>

      <Dialog open={rsvpOpen} onOpenChange={setRsvpOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">First, a quick RSVP</DialogTitle>
            <DialogDescription>
              Tell us who you are so we can put your name next to{" "}
              {name.trim() ? `“${name.trim()}”` : "your dish"}. We’ll add it right after.
            </DialogDescription>
          </DialogHeader>
          <RsvpForm
            idPrefix="quick-rsvp"
            initial={null}
            compact
            submitLabel="Save and add our dish"
            onSaved={() => {
              setRsvpOpen(false);
              saveMutation.mutate(confirmed);
            }}
          />
        </DialogContent>
      </Dialog>
    </Section>
  );
}
