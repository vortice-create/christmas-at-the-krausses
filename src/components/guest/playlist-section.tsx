import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { normalizeSongKey } from "@/lib/dish-match";
import { addSong, deleteSong } from "@/lib/guest.functions";
import { GUEST_STATE_KEY } from "@/lib/guest-query";
import type { OwnHousehold, SongDTO } from "@/lib/guest-types";

import { FieldError, Section, SectionHeading } from "./ornaments";

function titleKey(song: string) {
  return normalizeSongKey(song, "").split("|")[0] ?? "";
}

export function PlaylistSection({
  songs,
  household,
  playlistUrl,
}: {
  songs: SongDTO[];
  household: OwnHousehold | null;
  playlistUrl: string | null;
}) {
  const queryClient = useQueryClient();
  const add = useServerFn(addSong);
  const remove = useServerFn(deleteSong);
  const [song, setSong] = useState("");
  const [artist, setArtist] = useState("");
  const [error, setError] = useState<string>();

  const typed = titleKey(song);
  const repeats =
    typed.length >= 3 ? songs.filter((s) => titleKey(s.song).includes(typed)).slice(0, 3) : [];

  const addMutation = useMutation({
    mutationFn: () => add({ data: { song, artist } }),
    onSuccess: async (result) => {
      if (result.status === "exists") {
        setError("That one is already on the list. Great minds!");
        return;
      }
      setSong("");
      setArtist("");
      await queryClient.invalidateQueries({ queryKey: GUEST_STATE_KEY });
      toast.success("Song request added.");
    },
    onError: () => toast.error("We couldn’t save your song request. Please try again."),
  });
  const removeMutation = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: GUEST_STATE_KEY }),
    onError: () => toast.error("We couldn’t remove that request. Please try again."),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (addMutation.isPending) return;
    if (!song.trim()) {
      setError("Please add a song title.");
      return;
    }
    setError(undefined);
    addMutation.mutate();
  }

  return (
    <Section id="playlist" className="bg-card/40">
      <SectionHeading eyebrow="Christmas Playlist" title="Help set the Christmas soundtrack." />

      <div className="mx-auto grid max-w-4xl gap-8 md:grid-cols-2">
        <div className="rounded-md border bg-card p-6 shadow-xl">
          <h3 className="font-display text-2xl">Suggest a song</h3>
          {household ? (
            <form noValidate onSubmit={submit} className="mt-4 grid gap-5">
              <div>
                <Label htmlFor="song-title">Song</Label>
                <Input
                  id="song-title"
                  value={song}
                  onChange={(e) => {
                    setSong(e.target.value);
                    setError(undefined);
                  }}
                  maxLength={120}
                  autoComplete="off"
                  aria-invalid={!!error}
                  aria-describedby={`song-repeats${error ? " song-error" : ""}`}
                  className="mt-2"
                />
                <div id="song-repeats" aria-live="polite">
                  {repeats.length > 0 ? (
                    <p className="mt-2 text-sm text-muted-foreground">
                      Already requested:{" "}
                      {repeats.map((s) => (s.artist ? `${s.song} (${s.artist})` : s.song)).join("; ")}
                    </p>
                  ) : null}
                </div>
                <FieldError id="song-error" message={error} />
              </div>
              <div>
                <Label htmlFor="song-artist">Artist (optional)</Label>
                <Input
                  id="song-artist"
                  value={artist}
                  onChange={(e) => setArtist(e.target.value)}
                  maxLength={120}
                  autoComplete="off"
                  className="mt-2"
                />
              </div>
              <Button type="submit" disabled={addMutation.isPending}>
                {addMutation.isPending ? "Adding…" : "Request this song"}
              </Button>
            </form>
          ) : (
            <div className="mt-3">
              <p className="text-sm text-muted-foreground">
                RSVP for your household first, then come back to add your favorites.
              </p>
              <Button asChild variant="outline" className="mt-4">
                <a href="#rsvp">Go to the RSVP</a>
              </Button>
            </div>
          )}
          {playlistUrl ? (
            <Button asChild variant="outline" className="mt-6 w-full">
              <a href={playlistUrl} target="_blank" rel="noreferrer">
                <ExternalLink /> Open the family playlist
              </a>
            </Button>
          ) : null}
        </div>

        <div>
          <h3 className="font-display text-2xl">Requested so far</h3>
          {songs.length === 0 ? (
            <p className="mt-4 font-display text-xl italic text-muted-foreground">
              No requests yet. Be the first to pick a song.
            </p>
          ) : (
            <ul data-testid="song-list" className="mt-4 divide-y divide-border border-y">
              {songs.map((s) => (
                <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-display text-xl leading-tight wrap-break-word">{s.song}</p>
                    <p className="text-sm text-muted-foreground">
                      {s.artist ? `${s.artist} · ` : ""}
                      {s.household}
                    </p>
                  </div>
                  {s.mine ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={`Remove ${s.song}`}
                      disabled={removeMutation.isPending}
                      onClick={() => removeMutation.mutate(s.id)}
                    >
                      <Trash2 />
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Section>
  );
}
