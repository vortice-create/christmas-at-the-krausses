import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { Gate } from "@/components/guest/gate";
import { GuestPage } from "@/components/guest/guest-page";
import type { FoodFilter } from "@/components/guest/food-section";
import { Button } from "@/components/ui/button";
import { guestStateQuery } from "@/lib/guest-query";

interface HomeSearch {
  code?: string;
  food?: "appetizer" | "dessert";
}

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): HomeSearch => {
    const result: HomeSearch = {};
    const code = search["code"];
    if (typeof code === "string" && code.length > 0 && code.length <= 100) result.code = code;
    else if (typeof code === "number") result.code = String(code);
    const food = search["food"];
    if (food === "appetizer" || food === "dessert") result.food = food;
    return result;
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(guestStateQuery),
  head: () => ({
    meta: [
      { title: "Christmas At The Krausses’" },
      { name: "description", content: "A private invitation to our family Christmas Day gathering." },
      { property: "og:title", content: "Christmas At The Krausses’" },
      { property: "og:description", content: "A private invitation to our family Christmas Day gathering." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
  errorComponent: IndexError,
  notFoundComponent: () => <p className="p-10 text-center">Page not found.</p>,
});

function IndexError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <main className="relative z-10 flex min-h-dvh flex-col items-center justify-center px-5 text-center">
      <h1 className="font-display text-3xl">The invitation didn’t load</h1>
      <p className="mt-2 text-muted-foreground">Please try again in a moment.</p>
      <Button
        className="mt-6"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </Button>
    </main>
  );
}

function Index() {
  const { data } = useSuspenseQuery(guestStateQuery);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  if (!data.unlocked) {
    return (
      <Gate
        logoUrl={data.logoUrl}
        initialCode={search.code}
        onUnlocked={() => void navigate({ to: ".", search: {}, replace: true })}
      />
    );
  }

  const setFilter = (filter: FoodFilter) =>
    void navigate({
      to: ".",
      search: filter === "all" ? {} : { food: filter },
      replace: true,
      resetScroll: false,
    });

  return (
    <GuestPage state={data} foodFilter={search.food ?? "all"} onFoodFilterChange={setFilter} />
  );
}
