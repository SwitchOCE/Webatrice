---
'@cockatrice/datatrice': minor
---

State for user reports and the moderation queue (Cockatrice 3.1). `server.reports` holds the caller's reports and the moderator queue as id lists over shared rows, full report details with chat log and comment thread, the reported user's history, queue statistics and the last replay fetched by game id, with selectors (`getMyReports`, `getReportQueue`, `getReportDetails`, `getReportQueueStatusCounts`, `getReportUserInfo`, `getReportStats`, `getReportReplay`, …). Assign and resolve confirmations update the stored row. `REPORT_RESOLVED` / `REPORT_COMMENT` notifications also raise `getLastReportNotice`, so views can pop up and refresh. `server.filterReports`, `countReportStatuses` and `isReportOpen` mirror desktop's queue filter and gating.

`ServerCapability` and `ReportStatus` are now also exported from the package root: inside the `server` namespace the bundler emitted `ServerCapability` as a type only, so `server.ServerCapability.REPORTS` was undefined at runtime.
