<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Guests never query the database from the browser: every guest read/write goes through `src/lib/guest.functions.ts`, which runs in `guest.server.ts` with the admin client; the signed `krauss_guest` session cookie (household id + edit-token hash) decides which household a browser may edit. Why: tables have host-only RLS, so private notes, emails and tokens cannot leak.
- Guest DTOs (`src/lib/guest-types.ts`) carry household display names only; never add contact details, private notes, ids of other households or token hashes to them. Why: other guests receive these payloads.
- There is no invitation code: the guest page is open to anyone with the link (the host shares it by group text), so guest reads need no session and `events.invite_code_hash` is unused. Why: host decision; never put anything in guest payloads that a stranger with the link must not see.
- Edit tokens are stored only as SHA-256 hashes; a household session is valid only while its hash matches the household row. Why: rotating/revoking a link signs old sessions out.
- Dessert saves go through the `save_dish` database function (advisory lock on event + normalized name). Why: two simultaneous claims must not both succeed unwarned. Name normalization lives in `src/lib/dish-match.ts` and is shared by browser and server.
- Every RSVP, dish, song request and winner row has an `event_id`; guests always see the single `is_active` event. Why: years are reused without losing earlier records.
- Host pages live under `src/routes/_authenticated/`; hosts read/write tables directly with the browser client under host-only RLS (`has_role(uid, 'host')`), and privileged host actions in `src/lib/host.functions.ts` re-check the role. Host access is granted by adding an email to `host_emails`.
- Host-uploaded images go to the private `event-media` bucket through `uploadEventMedia` and are shown via signed URLs; the bundled logo/trophy assets are the fallback.
- Single dark theme: all colours are tokens in `src/styles.css`; ivory "paper" panels use `text-paper-foreground`, never gold for small text.
- The site must stay `noindex` (root meta + `public/robots.txt`).
