import { useEffect, useState } from "react";

import { countdownState, type CountdownState, type EventTiming } from "@/lib/event-time";

function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

/** Client-only: the countdown depends on the current time, which the server render cannot know. */
export function Countdown({
  event,
  thankYouMessage,
}: {
  event: EventTiming;
  thankYouMessage: string | null;
}) {
  const [state, setState] = useState<CountdownState | null>(null);

  useEffect(() => {
    const tick = () => setState(countdownState(event));
    tick();
    const timer = window.setInterval(tick, 30_000);
    return () => window.clearInterval(timer);
  }, [event]);

  if (!state) return <p className="h-7" aria-hidden="true" />;

  let text: string;
  if (state.kind === "today") text = "Merry Christmas!";
  else if (state.kind === "after") text = thankYouMessage || "Thank you for celebrating with us.";
  else if (state.kind === "days") text = `${plural(state.days, "day")} until Christmas`;
  else {
    const bits = [
      state.days > 0 ? plural(state.days, "day") : null,
      state.days > 0 || state.hours > 0 ? plural(state.hours, "hour") : null,
      state.days === 0 ? plural(state.minutes, "minute") : null,
    ].filter(Boolean);
    text = `${bits.join(", ")} until we gather`;
  }

  return (
    <p data-testid="countdown" className="font-display text-xl italic text-ivory/90 sm:text-2xl">
      {text}
    </p>
  );
}
