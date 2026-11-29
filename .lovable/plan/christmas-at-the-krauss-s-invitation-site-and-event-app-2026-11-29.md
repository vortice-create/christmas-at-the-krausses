# Christmas At The Krauss's: invitation site and event app

## What guests get

One scrolling, phone-first page behind an invitation code, with navigation: The Day / RSVP / What to Bring / Trivia / Christmas Playlist.

1. **Invitation gate**: a simple "enter your invitation code" screen showing only the logo. Nothing else (address, guest names, food list) loads until the code is checked on the server.
2. **Hero**: your ornament logo, "You're invited", the supporting line, Christmas Day with whatever details are saved, and the two buttons ("RSVP for our family", "See what everyone's bringing"). On phones, a slim bottom bar offers "RSVP" and "Bring a dish".
3. **The Day**: arrival time, end time, address, parking notes, welcome message, RSVP deadline. Anything not yet filled in shows "Details coming soon"; directions and calendar buttons stay hidden until a time or address exists. Includes the understated countdown (days only until a time is set, "Merry Christmas!" on the day, your thank-you message afterward).
4. **RSVP, "Who's joining us?"**: one response per household with the fields and three attendance choices from your brief. Fields that do not apply to "We can't make it" are hidden. After saving, the matching confirmation appears with "Add what we're bringing" and "Edit our RSVP", plus a private edit link to copy and save.
5. **What to Bring, "What's coming to the table?"**: the shared list first (All / Appetizers / Desserts), then the form. Households can add several dishes and edit or remove only their own. Starting here without an RSVP leads through a short RSVP and keeps the dish being typed. Dish ideas, if shown, sit in a clearly labelled separate area.
6. **Duplicate dessert alert**: checks while typing and again on save, with the exact wording and the two actions from your brief. A softer "This looks similar" notice covers near matches.
7. **Trivia**: the featured section with your trophy photo, the copy and caption as written, contest details only once you supply them, and "Our first champion" with the placeholder line until a winner is entered.
8. **Christmas Playlist, "Help set the Christmas soundtrack."**: song and artist suggestions per household, a shared list, a notice when a song was already requested, and an optional playlist link.

## What hosts get

A separate sign-in at a host address, with:

- Confirmed household, adult and child totals; tentative and declined kept apart.
- RSVP editing, private contact details and dietary notes, guest list download.
- Food grouped by appetizer and dessert, with confirmed duplicates flagged.
- Song requests.
- Event settings, trivia details, winner entry (with optional photo), logo and trophy replacement, section on/off switches.
- Invitation link and code management.
- Per-household "create new edit link" (for a guest who lost theirs) and "revoke link".
- "Start next year": copies settings into a new event year; earlier years stay intact and viewable.

## Look and feel

- Colours exactly as given: midnight pine background, forest green surfaces, burgundy and wine for buttons and selected states, champagne gold for fine rules and small accents, warm ivory for text and occasional paper-like panels.
- Cormorant Garamond headings, Inter for body and controls, a restrained script for short accents only.
- Thin gold rules, generous spacing, light paper texture, small evergreen and ribbon touches. Gold never used for small text on ivory.
- The logo is used as the supplied image, uncropped, with the page colour matched to its background and a soft fade at its edges so it blends in.
- The trophy is shown whole, uncropped, on a dark panel with room around it; beside the copy on wide screens, stacked on phones.
- Gentle transitions that switch off for reduced-motion settings; large tap targets; visible keyboard focus; labelled form fields. No sound.
- The two "Our Christmas" boards are treated as style reference only and are not placed on the site.

## Build order

1. Visual system, page structure, invitation gate, logo and trophy in place.
2. Storage and event settings; host sign-in and host area shell.
3. Household RSVP with edit links and the declined-with-dishes prompt.
4. Food list, dish form, duplicate dessert handling.
5. Trivia details and champion, countdown, calendar actions, song requests.
6. Host tools: totals, editing, download, uploads, code management, next-year copy.
7. Checks from section 12 of your brief, run on a narrow phone width and on desktop.

## Things I need from you during the build

- **Host email address(es)**: who should be able to sign in as host. Hosts will sign in with email and password; only addresses you name get host access.
- **Invitation code**: I will set a starting code and show it to you; you can change it in the host area.

## Things to know

- **Trophy engraving**: the trophy photo you attached is a gold Santa on a round base with no engraving visible in the picture. I will show it exactly as supplied; if there is a version with the engraving, send it and I will swap it in (or upload it later from the host area).
- **Email**: no email service is set up, so emailed receipts and emailed link recovery will be left out, not faked. RSVPs never depend on email. Lost links are recovered by the host.
- **Arrival time, address and other details** start empty, as you asked. Nothing is invented: no sample guests, dishes, winners or contest rules.
- **Later additions** (photo wall, practice quiz, movie or song poll, team-name signup) are not part of this build.

## Technical details

- Backend: Lovable Cloud (database, file storage, host sign-in).
- Tables, every guest record tied to an event year:
  - `events`: year, date, timezone, arrival/end time, address, parking, welcome and thank-you messages, RSVP deadline, playlist link, section toggles, trivia time/format/categories/rules, hashed invitation code, logo/trophy file references, active flag.
  - `households`: event, household name, contact name, attendance status, adults, children, email, private note, hashed edit token, token revoked flag, submission key for retry safety.
  - `dishes`: event, household, category, name, normalised name, quantity, tags, note, duplicate-confirmed flag.
  - `song_requests`: event, household, song, artist, normalised key.
  - `trivia_winners`: event, name, optional photo.
  - `user_roles` with a `has_role` function for hosts.
- Access: row-level security on every table with host-only policies and no guest (anonymous) policies. Guests never query tables from the browser; all guest reads and writes go through server functions that verify a signed, http-only event session cookie (set after the invitation code is checked) and, for edits, a household session cookie (set on RSVP or by opening a valid edit link). Server responses to guests include only dish names, household display names, tags, notes on dishes and song requests; never contact details, dietary notes or tokens.
- Edit links: random 256-bit token, only its hash stored; opening the link exchanges it for the household session. Host can rotate or revoke.
- Duplicate desserts: shared normaliser (case, spacing, punctuation, simple plurals) plus a small alias list and a similarity score that compares the distinguishing words, so "apple pie" and "pumpkin pie" do not match. The save runs in one database function that takes a per-event, per-name lock, re-checks, and only inserts when there is no match or the guest explicitly confirmed; the dish being edited is excluded.
- Double taps and retries: each RSVP and dish submission carries a one-time key with a uniqueness rule, and buttons disable while saving.
- Shared lists refresh after each change and on a short interval and on tab focus for other guests.
- Calendar: `.ics` served from a server route and a Google Calendar link, both built from saved details in America/New_York.
- Indexing: `noindex` on every page and a disallow-all robots file.
- Assets: logo and trophy uploaded as hosted images; host replacements go to file storage.
- Tests: dish-name matching (exact, similar, different), attendance totals (tentative and declined excluded), countdown states, RSVP validation.
