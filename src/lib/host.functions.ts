import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import * as host from "./host.server";

// Every host function re-checks the host role on the server; the page guard is only UI.
export const setInviteCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ eventId: z.uuid(), code: z.string().trim().min(6).max(60) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await host.assertHost(context.supabase, context.userId);
    return host.setInviteCode(data.eventId, data.code);
  });

export const hostCreateEditLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ householdId: z.uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await host.assertHost(context.supabase, context.userId);
    return host.createEditLinkFor(data.householdId);
  });

export const uploadEventMedia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        eventId: z.uuid(),
        kind: z.enum(["logo", "trophy", "winner"]),
        contentType: z.enum(["image/webp", "image/png", "image/jpeg"]),
        base64: z.string().min(1).max(11_000_000),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await host.assertHost(context.supabase, context.userId);
    return host.uploadEventMedia(data);
  });

export const getHostMedia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ eventId: z.uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await host.assertHost(context.supabase, context.userId);
    return host.getHostMedia(data.eventId);
  });

export const startNextYear = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ fromEventId: z.uuid(), year: z.number().int().min(2024).max(2200) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await host.assertHost(context.supabase, context.userId);
    return host.startNextYear(data.fromEventId, data.year);
  });

export const setActiveEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ eventId: z.uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await host.assertHost(context.supabase, context.userId);
    return host.setActiveEvent(data.eventId);
  });
