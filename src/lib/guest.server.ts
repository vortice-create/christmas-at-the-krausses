// Server-only guest logic. Guests have no database access of their own: every read and write
// here first checks the signed session cookie (invitation + household edit session).
import { useSession } from "@tanstack/react-start/server";

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Tables } from "@/integrations/supabase/types";

import { findDishMatch, normalizeDishName, normalizeSongKey } from "./dish-match";
import type {
  AddSongResult,
  ChampionDTO,
  DishCategory,
  DishDTO,
  GuestState,
  OwnHousehold,
  PublicEvent,
  SaveDishResult,
  SaveRsvpResult,
  SongDTO,
} from "./guest-types";
import type { Attendance, RsvpInput } from "./rsvp";

type EventRow = Tables<"events">;
type HouseholdRow = Tables<"households">;

interface GuestSession {
  inviteHash?: string;
  householdId?: string;
  tokenHash?: string;
}

const MEDIA_BUCKET = "event-media";

function sessionConfig() {
  const password = process.env["SESSION_SECRET"];
  if (!password) throw new Error("SESSION_SECRET is not configured");
  return {
    password,
    name: "krauss_guest",
    maxAge: 60 * 60 * 24 * 180,
    // SameSite=None so the session also works inside the editor preview frame.
    cookie: { sameSite: "none" as const, secure: true, httpOnly: true, path: "/" },
  };
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function hashInviteCode(code: string): Promise<string> {
  return sha256Hex(`krauss-invite:${code.trim().toLowerCase().replace(/\s+/g, "")}`);
}

export function hashEditToken(token: string): Promise<string> {
  return sha256Hex(`krauss-edit:${token}`);
}

export function newEditToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function signedMediaUrl(path: string | null): Promise<string | null> {
  if (!path) return null;
  const { data } = await supabaseAdmin.storage.from(MEDIA_BUCKET).createSignedUrl(path, 60 * 60 * 12);
  return data?.signedUrl ?? null;
}

async function getActiveEvent(): Promise<EventRow> {
  const { data, error } = await supabaseAdmin
    .from("events")
    .select("*")
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw new Error("Could not load the event");
  if (!data) throw new Error("No active event");
  return data;
}

interface GuestContext {
  session: Awaited<ReturnType<typeof useSession<GuestSession>>>;
  event: EventRow;
  invited: boolean;
  household: HouseholdRow | null;
}

async function resolveGuest(): Promise<GuestContext> {
  const session = await useSession<GuestSession>(sessionConfig());
  const event = await getActiveEvent();
  const invited = !!event.invite_code_hash && session.data.inviteHash === event.invite_code_hash;
  let household: HouseholdRow | null = null;
  if (invited && session.data.householdId && session.data.tokenHash) {
    const { data } = await supabaseAdmin
      .from("households")
      .select("*")
      .eq("id", session.data.householdId)
      .maybeSingle();
    if (
      data &&
      data.event_id === event.id &&
      !data.token_revoked &&
      data.edit_token_hash === session.data.tokenHash
    ) {
      household = data;
    }
  }
  return { session, event, invited, household };
}

async function requireInvited(): Promise<GuestContext> {
  const ctx = await resolveGuest();
  if (!ctx.invited) throw new Error("Invitation required");
  return ctx;
}

async function requireHousehold(): Promise<GuestContext & { household: HouseholdRow }> {
  const ctx = await requireInvited();
  if (!ctx.household) throw new Error("Household session required");
  return { ...ctx, household: ctx.household };
}

async function toPublicEvent(event: EventRow): Promise<PublicEvent> {
  const [logoUrl, trophyUrl] = await Promise.all([
    signedMediaUrl(event.logo_path),
    signedMediaUrl(event.trophy_path),
  ]);
  return {
    id: event.id,
    year: event.year,
    date: event.event_date,
    timezone: event.timezone,
    arrivalTime: event.arrival_time,
    endTime: event.end_time,
    address: event.address,
    parkingNotes: event.parking_notes,
    welcomeMessage: event.welcome_message,
    thankYouMessage: event.thank_you_message,
    rsvpDeadline: event.rsvp_deadline,
    playlistUrl: event.playlist_url,
    showTrivia: event.show_trivia,
    showPlaylist: event.show_playlist,
    showCountdown: event.show_countdown,
    triviaTime: event.trivia_time,
    triviaFormat: event.trivia_format,
    triviaCategories: event.trivia_categories,
    triviaRules: event.trivia_rules,
    logoUrl,
    trophyUrl,
  };
}

export async function loadGuestState(): Promise<GuestState> {
  const { event, invited, household } = await resolveGuest();
  if (!invited) return { unlocked: false, logoUrl: await signedMediaUrl(event.logo_path) };

  const [householdsRes, dishesRes, songsRes, winnersRes, eventsRes, publicEvent] = await Promise.all([
    supabaseAdmin.from("households").select("id, household_name").eq("event_id", event.id),
    supabaseAdmin
      .from("dishes")
      .select("id, household_id, category, name, quantity, tags, note, created_at")
      .eq("event_id", event.id)
      .order("created_at"),
    supabaseAdmin
      .from("song_requests")
      .select("id, household_id, song, artist, created_at")
      .eq("event_id", event.id)
      .order("created_at"),
    supabaseAdmin.from("trivia_winners").select("event_id, winner_name, photo_path"),
    supabaseAdmin.from("events").select("id, year"),
    toPublicEvent(event),
  ]);
  if (householdsRes.error || dishesRes.error || songsRes.error) {
    throw new Error("Could not load the guest lists");
  }

  // Only display names leave the server; contact details and notes never do.
  const names = new Map((householdsRes.data ?? []).map((h) => [h.id, h.household_name]));
  const dishes: DishDTO[] = (dishesRes.data ?? []).map((d) => ({
    id: d.id,
    category: d.category as DishCategory,
    name: d.name,
    household: names.get(d.household_id) ?? "A guest",
    quantity: d.quantity,
    tags: d.tags,
    note: d.note,
    mine: d.household_id === household?.id,
  }));
  const songs: SongDTO[] = (songsRes.data ?? []).map((s) => ({
    id: s.id,
    song: s.song,
    artist: s.artist,
    household: names.get(s.household_id) ?? "A guest",
    mine: s.household_id === household?.id,
  }));
  const years = new Map((eventsRes.data ?? []).map((e) => [e.id, e.year]));
  const champions: ChampionDTO[] = (
    await Promise.all(
      (winnersRes.data ?? []).map(async (w) => ({
        year: years.get(w.event_id) ?? event.year,
        name: w.winner_name,
        photoUrl: await signedMediaUrl(w.photo_path),
      })),
    )
  ).sort((a, b) => a.year - b.year);

  const own: OwnHousehold | null = household
    ? {
        householdName: household.household_name,
        contactName: household.contact_name,
        status: household.status as Attendance,
        adults: household.adults,
        children: household.children,
        email: household.email ?? "",
        note: household.private_note ?? "",
        dishCount: dishes.filter((d) => d.mine).length,
      }
    : null;

  return { unlocked: true, event: publicEvent, household: own, dishes, songs, champions };
}

export async function enterInviteCode(code: string): Promise<{ ok: boolean }> {
  const { session, event } = await resolveGuest();
  const hash = await hashInviteCode(code);
  if (!event.invite_code_hash || hash !== event.invite_code_hash) return { ok: false };
  await session.update({ ...session.data, inviteHash: hash });
  return { ok: true };
}

/** Opening a valid edit link starts that household's edit session (and counts as invited). */
export async function claimEditLink(token: string): Promise<{ ok: boolean }> {
  const session = await useSession<GuestSession>(sessionConfig());
  const event = await getActiveEvent();
  const tokenHash = await hashEditToken(token);
  const { data } = await supabaseAdmin
    .from("households")
    .select("id, event_id, token_revoked")
    .eq("edit_token_hash", tokenHash)
    .maybeSingle();
  if (!data || data.token_revoked || data.event_id !== event.id || !event.invite_code_hash) {
    return { ok: false };
  }
  await session.update({ inviteHash: event.invite_code_hash, householdId: data.id, tokenHash });
  return { ok: true };
}

export async function saveRsvp(
  input: RsvpInput & { submissionKey: string; releaseDishes?: boolean | undefined },
): Promise<SaveRsvpResult> {
  const { session, event, household } = await requireInvited();
  const declined = input.status === "declined";
  const values = {
    household_name: input.householdName,
    contact_name: input.contactName,
    status: input.status,
    adults: declined ? 0 : input.adults,
    children: declined ? 0 : input.children,
    email: input.email || null,
    private_note: input.note || null,
    updated_at: new Date().toISOString(),
  };

  if (household) {
    if (declined) {
      const { count } = await supabaseAdmin
        .from("dishes")
        .select("id", { count: "exact", head: true })
        .eq("household_id", household.id);
      const dishCount = count ?? 0;
      if (dishCount > 0 && input.releaseDishes === undefined) {
        return { status: "confirm_release", dishCount };
      }
      if (dishCount > 0 && input.releaseDishes) {
        const { error } = await supabaseAdmin.from("dishes").delete().eq("household_id", household.id);
        if (error) throw new Error("Could not release dishes");
      }
    }
    const { error } = await supabaseAdmin.from("households").update(values).eq("id", household.id);
    if (error) throw new Error("Could not save the RSVP");
    return { status: "saved", created: false, editToken: null };
  }

  const token = newEditToken();
  const tokenHash = await hashEditToken(token);
  const { data, error } = await supabaseAdmin
    .from("households")
    .insert({
      ...values,
      event_id: event.id,
      edit_token_hash: tokenHash,
      submission_key: input.submissionKey,
    })
    .select("id")
    .single();

  if (error) {
    // A double tap or retry: the first submission already created the household.
    if (error.code === "23505") {
      const { data: existing } = await supabaseAdmin
        .from("households")
        .select("id, edit_token_hash, event_id")
        .eq("submission_key", input.submissionKey)
        .maybeSingle();
      if (existing?.edit_token_hash && existing.event_id === event.id) {
        await session.update({
          ...session.data,
          householdId: existing.id,
          tokenHash: existing.edit_token_hash,
        });
        return { status: "saved", created: false, editToken: null };
      }
    }
    throw new Error("Could not save the RSVP");
  }

  await session.update({ ...session.data, householdId: data.id, tokenHash });
  return { status: "saved", created: true, editToken: token };
}

/** Replaces the household's edit link; the previous link stops working. */
export async function createEditLink(): Promise<{ token: string }> {
  const { session, household } = await requireHousehold();
  const token = newEditToken();
  const tokenHash = await hashEditToken(token);
  const { error } = await supabaseAdmin
    .from("households")
    .update({ edit_token_hash: tokenHash })
    .eq("id", household.id);
  if (error) throw new Error("Could not create a new link");
  await session.update({ ...session.data, tokenHash });
  return { token };
}

export async function forgetHousehold(): Promise<{ ok: true }> {
  const session = await useSession<GuestSession>(sessionConfig());
  const next: GuestSession = {};
  if (session.data.inviteHash) next.inviteHash = session.data.inviteHash;
  await session.clear();
  await session.update(next);
  return { ok: true };
}

export interface DishInput {
  id: string | null;
  category: DishCategory;
  name: string;
  quantity: string;
  tags: string[];
  note: string;
  confirmDuplicate: boolean;
  submissionKey: string;
}

export async function saveDish(input: DishInput): Promise<SaveDishResult> {
  const { event, household } = await requireHousehold();
  if (household.status === "declined") return { status: "not_attending" };

  const normalized = normalizeDishName(input.name);
  if (!normalized) throw new Error("Dish name is required");

  let similarConfirmed = false;
  if (input.category === "dessert") {
    const [dishesRes, householdsRes] = await Promise.all([
      supabaseAdmin
        .from("dishes")
        .select("id, name, category, household_id")
        .eq("event_id", event.id)
        .eq("category", "dessert"),
      supabaseAdmin.from("households").select("id, household_name").eq("event_id", event.id),
    ]);
    const names = new Map((householdsRes.data ?? []).map((h) => [h.id, h.household_name]));
    const existing = (dishesRes.data ?? []).map((d) => ({
      id: d.id,
      name: d.name,
      category: d.category,
      household: names.get(d.household_id) ?? "A guest",
    }));
    const match = findDishMatch(input.name, "dessert", existing, input.id);
    if (match?.kind === "similar") {
      if (!input.confirmDuplicate) {
        return {
          status: "duplicate",
          kind: "similar",
          household: match.dish.household,
          dish: match.dish.name,
        };
      }
      similarConfirmed = true;
    }
  }

  // The exact-match check and the save happen together in the database, under a lock on this
  // dessert name, so two guests saving at once cannot both slip through unwarned.
  const { data, error } = await supabaseAdmin.rpc("save_dish", {
    p_event_id: event.id,
    p_household_id: household.id,
    p_dish_id: input.id as unknown as string,
    p_category: input.category,
    p_name: input.name,
    p_normalized_name: normalized,
    p_quantity: (input.quantity || null) as unknown as string,
    p_tags: input.tags,
    p_note: (input.note || null) as unknown as string,
    p_confirm_duplicate: input.confirmDuplicate,
    p_similar_confirmed: similarConfirmed,
    p_submission_key: input.submissionKey,
  });
  if (error) throw new Error("Could not save the dish");
  const result = data as { status?: string; household?: string; dish?: string } | null;
  if (result?.status === "duplicate") {
    return {
      status: "duplicate",
      kind: "exact",
      household: result.household ?? "Another household",
      dish: result.dish ?? input.name,
    };
  }
  if (result?.status !== "saved") throw new Error("Could not save the dish");
  return { status: "saved" };
}

export async function deleteDish(id: string): Promise<{ ok: true }> {
  const { household } = await requireHousehold();
  const { error } = await supabaseAdmin
    .from("dishes")
    .delete()
    .eq("id", id)
    .eq("household_id", household.id);
  if (error) throw new Error("Could not remove the dish");
  return { ok: true };
}

export async function addSong(song: string, artist: string): Promise<AddSongResult> {
  const { event, household } = await requireHousehold();
  const { error } = await supabaseAdmin.from("song_requests").insert({
    event_id: event.id,
    household_id: household.id,
    song,
    artist: artist || null,
    normalized_key: normalizeSongKey(song, artist),
  });
  if (error) {
    if (error.code === "23505") return { status: "exists" };
    throw new Error("Could not save the song request");
  }
  return { status: "saved" };
}

export async function deleteSong(id: string): Promise<{ ok: true }> {
  const { household } = await requireHousehold();
  const { error } = await supabaseAdmin
    .from("song_requests")
    .delete()
    .eq("id", id)
    .eq("household_id", household.id);
  if (error) throw new Error("Could not remove the song request");
  return { ok: true };
}
