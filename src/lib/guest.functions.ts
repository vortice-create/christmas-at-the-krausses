import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import * as guest from "./guest.server";
import { rsvpSchema } from "./rsvp";

export const getGuestState = createServerFn({ method: "GET" }).handler(async () =>
  guest.loadGuestState(),
);

export const enterInviteCode = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ code: z.string().trim().min(1).max(100) }).parse(d))
  .handler(async ({ data }) => guest.enterInviteCode(data.code));

export const claimEditLink = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token: z.string().min(20).max(200) }).parse(d))
  .handler(async ({ data }) => guest.claimEditLink(data.token));

export const saveRsvp = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    rsvpSchema
      .and(z.object({ submissionKey: z.uuid(), releaseDishes: z.boolean().optional() }))
      .parse(d),
  )
  .handler(async ({ data }) => guest.saveRsvp(data));

export const createEditLink = createServerFn({ method: "POST" }).handler(async () =>
  guest.createEditLink(),
);

export const forgetHousehold = createServerFn({ method: "POST" }).handler(async () =>
  guest.forgetHousehold(),
);

const dishSchema = z.object({
  id: z.uuid().nullable(),
  category: z.enum(["appetizer", "dessert"]),
  name: z.string().trim().min(1).max(80),
  quantity: z.string().trim().max(60),
  tags: z.array(z.string().trim().min(1).max(30)).max(8),
  note: z.string().trim().max(200),
  confirmDuplicate: z.boolean(),
  submissionKey: z.uuid(),
});

export const saveDish = createServerFn({ method: "POST" })
  .inputValidator((d) => dishSchema.parse(d))
  .handler(async ({ data }) => guest.saveDish(data));

export const deleteDish = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id: z.uuid() }).parse(d))
  .handler(async ({ data }) => guest.deleteDish(data.id));

export const addSong = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({ song: z.string().trim().min(1).max(120), artist: z.string().trim().max(120) })
      .parse(d),
  )
  .handler(async ({ data }) => guest.addSong(data.song, data.artist));

export const deleteSong = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id: z.uuid() }).parse(d))
  .handler(async ({ data }) => guest.deleteSong(data.id));
