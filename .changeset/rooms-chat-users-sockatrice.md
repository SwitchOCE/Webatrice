---
'@cockatrice/sockatrice': minor
---

Room and chat commands now report their failures the way desktop handles them.

**Joining a room.** `joinRoom` reports a rejected user-initiated join through the new `IRoomResponse.joinRoomFailed(roomId, responseCode)`; auto-joins stay silent. A `RespContextError` (the server still counts you as a member) is healed once by leaving and rejoining, as desktop does, before it is reported.

**Room chat flood.** `roomSay` reports a `RespChatFlood` rejection through the new `IRoomResponse.roomSayFlooded(roomId, message)` with the unsent text, mirroring desktop `TabRoom::sayFinished`.

**Private messages.** `message` reports `RespInIgnoreList`, `RespNameNotFound` and `RespChatFlood` rejections through the new `ISessionResponse.privateMessageFailed(userName, message, responseCode)` with the unsent text, as desktop `TabMessage::messageSent` handles them.

**A user's games.** `getGamesOfUser` reports the request through the new `ISessionResponse.getGamesOfUserPending(userName)` and `getGamesOfUserFailed(userName, responseCode)`, alongside the existing success callback.
