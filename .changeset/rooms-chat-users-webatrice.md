---
'@cockatrice/webatrice': minor
---

Rooms, chat and user-menu parity with desktop Cockatrice.

**Room permissions.** The rooms table shows a room's privilege level when its permission level is `none`, as desktop does, instead of always showing `none`.

**Room join errors.** A rejected join now explains why (the room doesn't exist, you lack the permission, or an unknown error with its code) and leaves you in the lobby to retry, instead of doing nothing.
