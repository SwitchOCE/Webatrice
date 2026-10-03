---
'@cockatrice/datatrice': minor
---

Room and chat state for desktop-parity failure feedback.

**Room join failures.** `rooms.joinRoomError` (`{ roomId, code }`) records a rejected room join, read with `rooms.Selectors.getJoinRoomError` and cleared with `rooms.Actions.clearJoinRoomError`.

**Room chat.** Messages from users on your ignore list are dropped as they arrive, history included, as desktop `TabRoom::processRoomSayEvent` does (inbound `addMessage` now goes through a `rooms/roomSayReceived` listener). A flood rejection appends a client notice line (`Message.notice === 'chatFlood'`) and dispatches `rooms.Actions.roomSayFlooded` with the unsent text.
