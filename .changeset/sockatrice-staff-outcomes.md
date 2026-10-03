---
'@cockatrice/sockatrice': minor
---

Staff commands report their outcome to the caller.

`moderator.forceActivateUser` now recognises Servatrice's `RespActivationAccepted` as a successful activation; before, a forced activation never reached `IModeratorResponse.forceActivateUser` and was logged as a failure. `forceActivateUser`, `grantReplayAccess` and `removeUserAvatar` take optional success and `onFailure(responseCode)` callbacks, and the staff lookups `reportUserInfo`, `getUserAlts`, `getUserSessions`, `getModeratorLastLogins`, `listCardArtRules` and `developer.getServerStats` take an optional trailing `onFailure(responseCode)`, so a view can explain an error or leave its loading state. Results still go through `IWebClientResponse`.
