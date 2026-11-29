import type { SupabaseClient } from "@supabase/supabase-js";

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Database } from "@/integrations/supabase/types";

import { hashEditToken, hashInviteCode, newEditToken, signedMediaUrl } from "./guest.server";

export async function assertHost(client: SupabaseClient<Database>, userId: string): Promise<void> {
  const { data, error } = await client.rpc("has_role", { _user_id: userId, _role: "host" });
  if (error || data !== true) throw new Error("Forbidden: host access required");
}

export async function setInviteCode(eventId: string, code: string): Promise<{ ok: true }> {
  const { error } = await supabaseAdmin
    .from("events")
    .update({ invite_code_hash: await hashInviteCode(code) })
    .eq("id", eventId);
  if (error) throw new Error("Could not save the invitation code");
  return { ok: true };
}

export async function createEditLinkFor(householdId: string): Promise<{ token: string }> {
  const token = newEditToken();
  const { error } = await supabaseAdmin
    .from("households")
    .update({ edit_token_hash: await hashEditToken(token), token_revoked: false })
    .eq("id", householdId);
  if (error) throw new Error("Could not create a new link");
  return { token };
}

const EXTENSION: Record<string, string> = {
  "image/webp": "webp",
  "image/png": "png",
  "image/jpeg": "jpg",
};

export async function uploadEventMedia(input: {
  eventId: string;
  kind: "logo" | "trophy" | "winner";
  contentType: string;
  base64: string;
}): Promise<{ path: string; url: string | null }> {
  const binary = atob(input.base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const path = `${input.eventId}/${input.kind}-${Date.now()}.${EXTENSION[input.contentType] ?? "img"}`;
  const { error } = await supabaseAdmin.storage
    .from("event-media")
    .upload(path, bytes, { contentType: input.contentType, upsert: false });
  if (error) throw new Error("Could not upload the image");

  if (input.kind === "logo" || input.kind === "trophy") {
    const column = input.kind === "logo" ? { logo_path: path } : { trophy_path: path };
    const { error: updateError } = await supabaseAdmin
      .from("events")
      .update(column)
      .eq("id", input.eventId);
    if (updateError) throw new Error("Could not save the image");
  }
  return { path, url: await signedMediaUrl(path) };
}

export async function getHostMedia(eventId: string) {
  const [{ data: event }, { data: winner }] = await Promise.all([
    supabaseAdmin.from("events").select("logo_path, trophy_path").eq("id", eventId).maybeSingle(),
    supabaseAdmin.from("trivia_winners").select("photo_path").eq("event_id", eventId).maybeSingle(),
  ]);
  const [logoUrl, trophyUrl, winnerPhotoUrl] = await Promise.all([
    signedMediaUrl(event?.logo_path ?? null),
    signedMediaUrl(event?.trophy_path ?? null),
    signedMediaUrl(winner?.photo_path ?? null),
  ]);
  return { logoUrl, trophyUrl, winnerPhotoUrl };
}

/** Copies settings into a new year. Earlier years keep all of their RSVPs, dishes and songs. */
export async function startNextYear(fromEventId: string, year: number): Promise<{ id: string }> {
  const { data: source, error } = await supabaseAdmin
    .from("events")
    .select("*")
    .eq("id", fromEventId)
    .single();
  if (error) throw new Error("Could not load the event to copy");
  const { id: _id, created_at: _created, is_active: _active, ...settings } = source;
  const { data, error: insertError } = await supabaseAdmin
    .from("events")
    .insert({
      ...settings,
      year,
      event_date: `${year}-12-25`,
      rsvp_deadline: null,
      is_active: false,
    })
    .select("id")
    .single();
  if (insertError) {
    if (insertError.code === "23505") throw new Error("That year already exists");
    throw new Error("Could not create the new year");
  }
  return { id: data.id };
}

export async function setActiveEvent(eventId: string): Promise<{ ok: true }> {
  const off = await supabaseAdmin.from("events").update({ is_active: false }).eq("is_active", true);
  if (off.error) throw new Error("Could not switch the active year");
  const on = await supabaseAdmin.from("events").update({ is_active: true }).eq("id", eventId);
  if (on.error) throw new Error("Could not switch the active year");
  return { ok: true };
}
