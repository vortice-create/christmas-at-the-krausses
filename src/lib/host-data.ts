import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type EventRow = Tables<"events">;
export type HouseholdRow = Tables<"households">;
export type DishRow = Tables<"dishes">;
export type SongRow = Tables<"song_requests">;
export type WinnerRow = Tables<"trivia_winners">;

// Host reads go straight to the database as the signed-in host; the database only answers hosts.
export const hostEventsQuery = queryOptions({
  queryKey: ["host", "events"],
  queryFn: async (): Promise<EventRow[]> => {
    const { data, error } = await supabase.from("events").select("*").order("year");
    if (error) throw error;
    return data;
  },
});

export const hostRoleQuery = (userId: string) =>
  queryOptions({
    queryKey: ["host", "role", userId],
    queryFn: async (): Promise<boolean> => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "host" });
      if (error) throw error;
      return data === true;
    },
  });

export interface HostEventData {
  households: HouseholdRow[];
  dishes: DishRow[];
  songs: SongRow[];
  winner: WinnerRow | null;
}

export const hostEventDataQuery = (eventId: string) =>
  queryOptions({
    queryKey: ["host", "event", eventId],
    queryFn: async (): Promise<HostEventData> => {
      const [households, dishes, songs, winner] = await Promise.all([
        supabase.from("households").select("*").eq("event_id", eventId).order("household_name"),
        supabase.from("dishes").select("*").eq("event_id", eventId).order("created_at"),
        supabase.from("song_requests").select("*").eq("event_id", eventId).order("created_at"),
        supabase.from("trivia_winners").select("*").eq("event_id", eventId).maybeSingle(),
      ]);
      const failed = households.error ?? dishes.error ?? songs.error ?? winner.error;
      if (failed) throw failed;
      return {
        households: households.data ?? [],
        dishes: dishes.data ?? [],
        songs: songs.data ?? [],
        winner: winner.data ?? null,
      };
    },
    refetchInterval: 30_000,
  });

export const selectClass =
  "h-11 w-full rounded-md border border-input bg-background/50 px-3 text-base md:text-sm";

/** Shrinks a picture in the browser (never cropping it) and returns it ready to upload. */
export async function imageToUpload(
  file: File,
  maxSide = 1600,
): Promise<{ base64: string; contentType: "image/webp" }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.9));
  if (!blob) throw new Error("Could not read that image");
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return { base64: btoa(binary), contentType: "image/webp" };
}
