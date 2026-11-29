import { queryOptions } from "@tanstack/react-query";

import { getGuestState } from "./guest.functions";

export const GUEST_STATE_KEY = ["guest-state"] as const;

// Refetches on an interval and on tab focus so other guests' changes show up without a reload.
export const guestStateQuery = queryOptions({
  queryKey: GUEST_STATE_KEY,
  queryFn: () => getGuestState(),
  staleTime: 5_000,
  refetchInterval: 20_000,
  refetchOnWindowFocus: true,
});
