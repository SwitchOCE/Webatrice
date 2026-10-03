---
'@cockatrice/datatrice': minor
---

New `server/moderatorCommandFailed` and `server/adminCommandFailed` signal actions carry failed moderator/admin commands to the UI, and `server.Selectors.getWarnListForUser` returns the official warning reasons Servatrice offered for a user. `adjustMod` now leaves a role untouched when its flag was not part of the command, so promoting a moderator to judge no longer strips their moderator flag locally, and it also refreshes the user's profile snapshot.
