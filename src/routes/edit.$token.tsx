import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { claimEditLink } from "@/lib/guest.functions";
import { GUEST_STATE_KEY } from "@/lib/guest-query";

export const Route = createFileRoute("/edit/$token")({
  head: () => ({
    meta: [
      { title: "Edit your RSVP | Christmas At The Krausses’" },
      { name: "description", content: "Open your household’s private RSVP." },
      { property: "og:title", content: "Edit your RSVP | Christmas At The Krausses’" },
      { property: "og:description", content: "Open your household’s private RSVP." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  component: EditLink,
});

function EditLink() {
  const { token } = Route.useParams();
  const claim = useServerFn(claimEditLink);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const started = useRef(false);
  const [failed, setFailed] = useState(false);

  // The link is checked on the server; a valid one starts this household's edit session.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    claim({ data: { token } })
      .then(async (result) => {
        if (!result.ok) {
          setFailed(true);
          return;
        }
        await queryClient.invalidateQueries({ queryKey: GUEST_STATE_KEY });
        await navigate({ to: "/", hash: "rsvp", replace: true });
      })
      .catch(() => setFailed(true));
  }, [claim, token, navigate, queryClient]);

  return (
    <main className="relative z-10 flex min-h-dvh flex-col items-center justify-center px-5 text-center">
      {failed ? (
        <>
          <h1 className="font-display text-3xl">This edit link doesn’t work anymore</h1>
          <p className="mt-3 max-w-md text-muted-foreground">
            It may have been replaced by a newer link. Ask the hosts for a fresh one, or open the
            invitation with your code.
          </p>
          <Button asChild className="mt-6">
            <Link to="/">Go to the invitation</Link>
          </Button>
        </>
      ) : (
        <p role="status" className="font-display text-2xl italic">
          Opening your RSVP…
        </p>
      )}
    </main>
  );
}
