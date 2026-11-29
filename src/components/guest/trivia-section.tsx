import trophyAsset from "@/assets/trophy.webp.asset.json";
import type { ChampionDTO, PublicEvent } from "@/lib/guest-types";

import { GoldRule, Section } from "./ornaments";

export function TriviaSection({
  event,
  champions,
}: {
  event: PublicEvent;
  champions: ChampionDTO[];
}) {
  const details = [
    { label: "When", value: event.triviaTime },
    { label: "Format", value: event.triviaFormat },
    { label: "Categories", value: event.triviaCategories },
    { label: "Rules", value: event.triviaRules },
  ].filter((d): d is { label: string; value: string } => !!d.value);

  return (
    <Section id="trivia" className="bg-linear-to-b from-wine via-wine to-background">
      <div className="grid items-center gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-14">
        <figure className="mx-auto w-full max-w-sm">
          <div className="rounded-sm border border-gold/60 bg-radial from-forest-glow to-background p-6 shadow-2xl sm:p-8">
            <img
              src={event.trophyUrl ?? trophyAsset.url}
              alt="The Christmas trivia trophy: a golden Santa figure on a round base"
              width={800}
              height={1400}
              loading="lazy"
              className="mx-auto h-auto max-h-[30rem] w-auto max-w-full object-contain"
            />
          </div>
          <figcaption className="mt-4 text-center font-display text-xl italic text-ivory/90">
            One trophy. A whole year of bragging rights.
          </figcaption>
        </figure>

        <div className="text-center md:text-left">
          <p className="eyebrow text-gold">New this Christmas</p>
          <h2 className="mt-3 font-display text-4xl font-medium leading-tight text-balance sm:text-5xl">
            Christmas At The Krausses’ Trivia Contest
          </h2>
          <p className="mt-4 font-display text-2xl italic">
            Brush up. Bragging rights are on the line.
          </p>
          <GoldRule className="my-6 md:justify-start" />
          <p className="leading-relaxed text-muted-foreground">
            A new Christmas tradition starts this year. Brush up on your Christmas trivia and come
            ready for a little friendly competition. Who will be the first to take home the trophy?
          </p>

          {details.length > 0 ? (
            <dl className="mt-8 grid gap-5 text-left">
              {details.map((d) => (
                <div key={d.label} className="border-l border-gold/50 pl-4">
                  <dt className="eyebrow text-gold">{d.label}</dt>
                  <dd className="mt-1 whitespace-pre-line leading-relaxed">{d.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}

          <div className="mt-10 rounded-md border bg-background/40 p-5 text-left">
            <h3 className="eyebrow text-gold">
              {champions.length > 1 ? "Hall of Fame" : "Our first champion"}
            </h3>
            {champions.length === 0 ? (
              <p className="mt-2 font-display text-2xl italic">
                The first name goes here this Christmas.
              </p>
            ) : (
              <ul className="mt-3 grid gap-4">
                {champions.map((c) => (
                  <li key={c.year} className="flex items-center gap-4">
                    {c.photoUrl ? (
                      <img
                        src={c.photoUrl}
                        alt={`${c.name}, ${c.year} trivia champion`}
                        loading="lazy"
                        className="size-16 shrink-0 rounded-full border border-gold/60 object-cover"
                      />
                    ) : null}
                    <div className="min-w-0">
                      <p className="font-display text-2xl leading-tight wrap-break-word">{c.name}</p>
                      <p className="text-sm text-muted-foreground">Christmas {c.year}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </Section>
  );
}
