---
'@cockatrice/sockatrice': minor
---

Room and chat commands now report their failures the way desktop handles them.

**Joining a room.** `joinRoom` reports a rejected user-initiated join through the new `IRoomResponse.joinRoomFailed(roomId, responseCode)`; auto-joins stay silent. A `RespContextError` (the server still counts you as a member) is healed once by leaving and rejoining, as desktop does, before it is reported.
