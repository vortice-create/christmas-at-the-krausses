import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";

import logoAsset from "@/assets/logo.webp.asset.json";
import trophyAsset from "@/assets/trophy.webp.asset.json";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { imageToUpload, type EventRow, type WinnerRow } from "@/lib/host-data";
import { getHostMedia, uploadEventMedia } from "@/lib/host.functions";

const blank = (v: string) => (v.trim() === "" ? null : v.trim());

function useMedia(eventId: string) {
  const load = useServerFn(getHostMedia);
  return useQuery({
    queryKey: ["host", "media", eventId],
    queryFn: () => load({ data: { eventId } }),
  });
}

function useRefresh(eventId: string) {
  const queryClient = useQueryClient();
  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["host", "events"] }),
      queryClient.invalidateQueries({ queryKey: ["host", "event", eventId] }),
      queryClient.invalidateQueries({ queryKey: ["host", "media", eventId] }),
      queryClient.invalidateQueries({ queryKey: ["guest-state"] }),
    ]);
  };
}

function ImageSetting({
  eventId,
  kind,
  label,
  currentUrl,
  isCustom,
}: {
  eventId: string;
  kind: "logo" | "trophy";
  label: string;
  currentUrl: string;
  isCustom: boolean;
}) {
  const upload = useServerFn(uploadEventMedia);
  const refresh = useRefresh(eventId);
  const mutation = useMutation({
    mutationFn: async (file: File) => {
      const image = await imageToUpload(file);
      return upload({ data: { eventId, kind, ...image } });
    },
    onSuccess: async () => {
      await refresh();
      toast.success(`${label} updated.`);
    },
    onError: () => toast.error("Could not upload that image."),
  });
  const reset = useMutation({
    mutationFn: async () => {
      const column = kind === "logo" ? { logo_path: null } : { trophy_path: null };
      const { error } = await supabase.from("events").update(column).eq("id", eventId);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: () => toast.error("Could not restore the original image."),
  });

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-md border bg-card p-4">
      <img src={currentUrl} alt={`Current ${label.toLowerCase()}`} className="h-24 w-20 object-contain" />
      <div className="min-w-0">
        <Label htmlFor={`upload-${kind}`}>{label}</Label>
        <Input
          id={`upload-${kind}`}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="mt-2"
          disabled={mutation.isPending}
          onChange={(e: ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0];
            if (file) mutation.mutate(file);
            e.target.value = "";
          }}
        />
        <p className="mt-1.5 text-sm text-muted-foreground">
          {mutation.isPending ? "Uploading…" : "Shown whole, never cropped."}
        </p>
        {isCustom ? (
          <Button variant="link" className="h-auto p-0 text-sm" disabled={reset.isPending} onClick={() => reset.mutate()}>
            Use the original image
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export function HostSettings({ event }: { event: EventRow }) {
  const refresh = useRefresh(event.id);
  const media = useMedia(event.id);
  const [form, setForm] = useState({
    event_date: event.event_date,
    arrival_time: event.arrival_time?.slice(0, 5) ?? "",
    end_time: event.end_time?.slice(0, 5) ?? "",
    address: event.address ?? "",
    parking_notes: event.parking_notes ?? "",
    welcome_message: event.welcome_message ?? "",
    thank_you_message: event.thank_you_message ?? "",
    rsvp_deadline: event.rsvp_deadline ?? "",
    playlist_url: event.playlist_url ?? "",
  });
  const [toggles, setToggles] = useState({
    show_trivia: event.show_trivia,
    show_playlist: event.show_playlist,
    show_countdown: event.show_countdown,
  });
  const set = (key: keyof typeof form) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = useMutation({
    mutationFn: async () => {
      if (!form.event_date) throw new Error("Please choose the event date.");
      const url = form.playlist_url.trim();
      if (url && !/^https?:\/\//i.test(url)) throw new Error("The playlist link should start with https://");
      const { error } = await supabase
        .from("events")
        .update({
          event_date: form.event_date,
          arrival_time: blank(form.arrival_time),
          end_time: blank(form.end_time),
          address: blank(form.address),
          parking_notes: blank(form.parking_notes),
          welcome_message: blank(form.welcome_message),
          thank_you_message: blank(form.thank_you_message),
          rsvp_deadline: blank(form.rsvp_deadline),
          playlist_url: blank(form.playlist_url),
          ...toggles,
        })
        .eq("id", event.id);
      if (error) throw new Error("Could not save. Please try again.");
    },
    onSuccess: async () => {
      await refresh();
      toast.success("Event details saved.");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="grid gap-10">
      <form
        className="grid gap-5"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <h2 className="font-display text-3xl">Event details for {event.year}</h2>
        <p className="-mt-3 text-sm text-muted-foreground">
          Times are in {event.timezone}. Leave anything blank and guests see “Details coming soon.”
        </p>
        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <Label htmlFor="s-date">Date</Label>
            <Input id="s-date" type="date" className="mt-2" value={form.event_date} onChange={set("event_date")} />
          </div>
          <div>
            <Label htmlFor="s-arrive">Arrival time</Label>
            <Input id="s-arrive" type="time" className="mt-2" value={form.arrival_time} onChange={set("arrival_time")} />
          </div>
          <div>
            <Label htmlFor="s-end">End time (optional)</Label>
            <Input id="s-end" type="time" className="mt-2" value={form.end_time} onChange={set("end_time")} />
          </div>
        </div>
        <div>
          <Label htmlFor="s-address">Address</Label>
          <Textarea id="s-address" rows={2} className="mt-2" value={form.address} onChange={set("address")} />
        </div>
        <div>
          <Label htmlFor="s-parking">Parking notes</Label>
          <Textarea id="s-parking" rows={2} className="mt-2" value={form.parking_notes} onChange={set("parking_notes")} />
        </div>
        <div>
          <Label htmlFor="s-deadline">RSVP deadline</Label>
          <Input id="s-deadline" type="date" className="mt-2 sm:max-w-xs" value={form.rsvp_deadline} onChange={set("rsvp_deadline")} />
        </div>
        <div>
          <Label htmlFor="s-welcome">Host welcome message</Label>
          <Textarea id="s-welcome" rows={3} className="mt-2" value={form.welcome_message} onChange={set("welcome_message")} />
        </div>
        <div>
          <Label htmlFor="s-thanks">Thank-you message (shown after Christmas Day)</Label>
          <Textarea id="s-thanks" rows={2} className="mt-2" value={form.thank_you_message} onChange={set("thank_you_message")} />
        </div>
        <div>
          <Label htmlFor="s-playlist">Playlist link (optional)</Label>
          <Input id="s-playlist" type="url" className="mt-2" value={form.playlist_url} onChange={set("playlist_url")} />
        </div>

        <fieldset className="grid gap-3 rounded-md border p-4">
          <legend className="px-1 text-sm font-medium">Optional sections</legend>
          {(
            [
              ["show_countdown", "Christmas countdown"],
              ["show_trivia", "Trivia contest"],
              ["show_playlist", "Christmas playlist"],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="flex items-center justify-between gap-4">
              <Label htmlFor={`t-${key}`}>{label}</Label>
              <Switch
                id={`t-${key}`}
                checked={toggles[key]}
                onCheckedChange={(checked) => setToggles((t) => ({ ...t, [key]: checked }))}
              />
            </div>
          ))}
        </fieldset>
        <Button type="submit" size="lg" className="sm:w-fit" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save event details"}
        </Button>
      </form>

      <section className="grid gap-4">
        <h2 className="font-display text-3xl">Logo and trophy</h2>
        <ImageSetting
          eventId={event.id}
          kind="logo"
          label="Logo"
          currentUrl={media.data?.logoUrl ?? logoAsset.url}
          isCustom={!!event.logo_path}
        />
        <ImageSetting
          eventId={event.id}
          kind="trophy"
          label="Trophy photo"
          currentUrl={media.data?.trophyUrl ?? trophyAsset.url}
          isCustom={!!event.trophy_path}
        />
      </section>
    </div>
  );
}

export function HostTrivia({ event, winner }: { event: EventRow; winner: WinnerRow | null }) {
  const refresh = useRefresh(event.id);
  const media = useMedia(event.id);
  const upload = useServerFn(uploadEventMedia);
  const [form, setForm] = useState({
    trivia_time: event.trivia_time ?? "",
    trivia_format: event.trivia_format ?? "",
    trivia_categories: event.trivia_categories ?? "",
    trivia_rules: event.trivia_rules ?? "",
  });
  const [winnerName, setWinnerName] = useState(winner?.winner_name ?? "");
  const [photo, setPhoto] = useState<File | null>(null);
  const set = (key: keyof typeof form) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const saveDetails = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("events")
        .update({
          trivia_time: blank(form.trivia_time),
          trivia_format: blank(form.trivia_format),
          trivia_categories: blank(form.trivia_categories),
          trivia_rules: blank(form.trivia_rules),
        })
        .eq("id", event.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await refresh();
      toast.success("Trivia details saved.");
    },
    onError: () => toast.error("Could not save. Please try again."),
  });

  const saveWinner = useMutation({
    mutationFn: async () => {
      const name = winnerName.trim();
      if (!name) throw new Error("Please enter the winner’s name.");
      let photoPath = winner?.photo_path ?? null;
      if (photo) {
        const image = await imageToUpload(photo, 800);
        photoPath = (await upload({ data: { eventId: event.id, kind: "winner", ...image } })).path;
      }
      const { error } = await supabase
        .from("trivia_winners")
        .upsert({ event_id: event.id, winner_name: name, photo_path: photoPath }, { onConflict: "event_id" });
      if (error) throw new Error("Could not save the winner.");
    },
    onSuccess: async () => {
      setPhoto(null);
      await refresh();
      toast.success("Champion saved.");
    },
    onError: (e) => toast.error(e.message),
  });

  const clearWinner = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("trivia_winners").delete().eq("event_id", event.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      setWinnerName("");
      await refresh();
    },
    onError: () => toast.error("Could not remove the winner."),
  });

  return (
    <div className="grid gap-10">
      <form
        className="grid gap-5"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          saveDetails.mutate();
        }}
      >
        <h2 className="font-display text-3xl">Contest details</h2>
        <p className="-mt-3 text-sm text-muted-foreground">
          Guests only see the details you fill in. Blank ones stay hidden.
        </p>
        <div>
          <Label htmlFor="tr-time">Contest time</Label>
          <Input id="tr-time" className="mt-2" value={form.trivia_time} onChange={set("trivia_time")} />
        </div>
        <div>
          <Label htmlFor="tr-format">Format</Label>
          <Textarea id="tr-format" rows={2} className="mt-2" value={form.trivia_format} onChange={set("trivia_format")} />
        </div>
        <div>
          <Label htmlFor="tr-categories">Categories</Label>
          <Textarea id="tr-categories" rows={2} className="mt-2" value={form.trivia_categories} onChange={set("trivia_categories")} />
        </div>
        <div>
          <Label htmlFor="tr-rules">Rules</Label>
          <Textarea id="tr-rules" rows={3} className="mt-2" value={form.trivia_rules} onChange={set("trivia_rules")} />
        </div>
        <Button type="submit" size="lg" className="sm:w-fit" disabled={saveDetails.isPending}>
          {saveDetails.isPending ? "Saving…" : "Save trivia details"}
        </Button>
      </form>

      <form
        className="grid gap-5"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          saveWinner.mutate();
        }}
      >
        <h2 className="font-display text-3xl">{event.year} champion</h2>
        <div>
          <Label htmlFor="tr-winner">Winner’s name</Label>
          <Input id="tr-winner" className="mt-2" value={winnerName} onChange={(e) => setWinnerName(e.target.value)} />
        </div>
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
          {media.data?.winnerPhotoUrl ? (
            <img src={media.data.winnerPhotoUrl} alt="Current winner" className="size-20 rounded-full object-cover" />
          ) : (
            <span className="size-20 rounded-full border border-dashed" aria-hidden="true" />
          )}
          <div className="min-w-0">
            <Label htmlFor="tr-photo">Photo (optional)</Label>
            <Input
              id="tr-photo"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="mt-2"
              onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" size="lg" disabled={saveWinner.isPending}>
            {saveWinner.isPending ? "Saving…" : "Save champion"}
          </Button>
          {winner ? (
            <Button type="button" variant="outline" size="lg" disabled={clearWinner.isPending} onClick={() => clearWinner.mutate()}>
              Remove champion
            </Button>
          ) : null}
        </div>
      </form>
    </div>
  );
}
