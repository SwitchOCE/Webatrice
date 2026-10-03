---
'@cockatrice/webatrice': minor
---

Card database management, matching desktop's Card Database menu. The card-import dialog now has tabs for the Oracle import, the loaded data, Manage sets, custom tokens and card sources.

**Sources and reload.** Every imported file (cards.xml, tokens.xml, spoiler.xml, custom set files, editor tokens) is kept as a source, and the card tables are rebuilt from all of them in desktop's load order inside one transaction: the first file to define a card wins, later files add printings. Re-importing a file replaces the one of the same kind, custom sets can be added and removed, "Reload card database" re-derives everything, and a malformed file leaves the previous database untouched. The loaded-data tab lists each file with its counts, origin, version and import time.

**Updates.** Tokens and spoilers update straight from the URLs Oracle and desktop's spoiler updater use, including dropping spoiler.xml when spoiler season ends. "Check for card updates" compares the imported cards.xml with MTGJSON's current build and points at Oracle when a newer one exists.

**Manage sets.** Enable or disable sets, search, move sets to the top/up/down/bottom, restore the default order, or sort by a column and adopt it as the priority. The order decides which printing's art is shown and which printing the deck editor offers first. New sets found on import raise desktop's "New sets found" question.

**Custom tokens.** Add tokens (refusing names already in use), edit color, P/T and annotation, remove them and export them as `TK.xml`.

**Card sources.** An ordered list of picture URL templates (desktop's defaults and placeholders) is tried per printing after the card's own picture URL and before the Scryfall fallback; a failed image moves on to the next URL. `CardSourcesSettings` is exported for the Settings page.

Existing imports are migrated (Dexie v5) without a re-import.
