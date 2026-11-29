import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { DishRow, HouseholdRow, SongRow } from "@/lib/host-data";

export function HostFood({
  eventId,
  households,
  dishes,
}: {
  eventId: string;
  households: HouseholdRow[];
  dishes: DishRow[];
}) {
  const queryClient = useQueryClient();
  const byId = new Map(households.map((h) => [h.id, h]));
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("dishes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["host", "event", eventId] }),
    onError: () => toast.error("Could not remove that dish."),
  });

  return (
    <div className="grid gap-10">
      {(["appetizer", "dessert"] as const).map((category) => {
        const group = dishes.filter((d) => d.category === category);
        return (
          <section key={category}>
            <h2 className="font-display text-3xl">
              {category === "appetizer" ? "Appetizers" : "Desserts"} ({group.length})
            </h2>
            {group.length === 0 ? (
              <p className="mt-3 text-muted-foreground">Nothing signed up yet.</p>
            ) : (
              <ul className="mt-3 grid gap-3">
                {group.map((d) => {
                  const household = byId.get(d.household_id);
                  return (
                    <li key={d.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-md border bg-card p-4">
                      <div className="min-w-0 text-sm">
                        <p className="font-display text-2xl leading-tight wrap-break-word">{d.name}</p>
                        <p className="text-muted-foreground">
                          {household?.household_name ?? "Unknown household"}
                          {d.quantity ? ` · serves ${d.quantity}` : ""}
                        </p>
                        {d.tags.length > 0 ? <p className="mt-1">Tags: {d.tags.join(", ")}</p> : null}
                        {d.note ? <p className="mt-1 italic">“{d.note}”</p> : null}
                        <div className="mt-2 flex flex-wrap gap-2">
                          {d.duplicate_confirmed ? (
                            <span className="rounded-sm border border-gold bg-wine px-2 py-1">
                              Confirmed duplicate
                            </span>
                          ) : null}
                          {household?.status === "declined" ? (
                            <span className="rounded-sm border border-gold bg-wine px-2 py-1">
                              Household can’t make it
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="icon"
                        aria-label={`Remove ${d.name}`}
                        disabled={remove.isPending}
                        onClick={() => remove.mutate(d.id)}
                      >
                        <Trash2 />
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

export function HostSongs({
  eventId,
  households,
  songs,
}: {
  eventId: string;
  households: HouseholdRow[];
  songs: SongRow[];
}) {
  const queryClient = useQueryClient();
  const names = new Map(households.map((h) => [h.id, h.household_name]));
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("song_requests").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["host", "event", eventId] }),
    onError: () => toast.error("Could not remove that request."),
  });

  return (
    <section>
      <h2 className="font-display text-3xl">Song requests ({songs.length})</h2>
      {songs.length === 0 ? (
        <p className="mt-3 text-muted-foreground">No requests yet.</p>
      ) : (
        <ul className="mt-3 divide-y divide-border border-y">
          {songs.map((s) => (
            <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
              <div className="min-w-0">
                <p className="font-display text-xl wrap-break-word">{s.song}</p>
                <p className="text-sm text-muted-foreground">
                  {s.artist ? `${s.artist} · ` : ""}
                  {names.get(s.household_id) ?? "Unknown household"}
                </p>
              </div>
              <Button
                variant="outline"
                size="icon"
                aria-label={`Remove ${s.song}`}
                disabled={remove.isPending}
                onClick={() => remove.mutate(s.id)}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
