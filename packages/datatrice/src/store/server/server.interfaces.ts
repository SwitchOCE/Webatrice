import { App, Enriched } from '../../types';
import {
  Event_NotifyUser,
  Event_ServerShutdown,
  Event_UserMessage,
  Response_DeckList,
  Response_ReportStats,
  Response_ReportUserInfo,
  Response_WarnList,
  ServerInfo_Ban,
  ServerInfo_ChatMessage,
  ServerInfo_ReplayMatch,
  ServerInfo_Report,
  ServerInfo_User,
  ServerInfo_Warning,
} from '@cockatrice/sockatrice/generated';
import type { WebsocketTypes } from '@cockatrice/sockatrice/types';

export type TestConnectionStatus = 'testing' | 'success' | 'failed' | null;

export interface ServerState {
  initialized: boolean;
  testConnectionStatus: TestConnectionStatus;
  buddyList: { [userName: string]: ServerInfo_User };
  ignoreList: { [userName: string]: ServerInfo_User };
  info: ServerStateInfo;
  status: ServerStateStatus;
  // Keepalive health while the socket stays open: missedPongs > 0 means the
  // server is not answering pings (lagged or unreachable); 0 = healthy. The
  // transport never self-disconnects on silence — see sockatrice KeepAliveService.
  connectionHealth: ServerConnectionHealth;
  connectUnreachable: boolean;
  // Response.ResponseCode the server rejected the last login with (e.g.
  // RespPasswordChangeRequired, RespServerFull), so the login screen can explain
  // it in the user's language; null when no login has been rejected since the
  // last connection attempt. status.description carries the English fallback.
  loginFailureCode: number | null;
  logs: ServerStateLogs;
  user: ServerInfo_User | null;
  users: { [userName: string]: ServerInfo_User };
  sortUsersBy: ServerStateSortUsersBy;
  // Active UI locale as a BCP-47 tag (webatrice normalizes the underscore
  // Cockatrice code via toBcp47 before dispatching setLocale). Feeds the
  // locale-aware string collation in the sorted-user/game selectors; undefined
  // means "use the environment default". Preserved across connection resets.
  locale: string | undefined;
  messages: {
    [userName: string]: Event_UserMessage[];
  };
  userInfo: {
    [userName: string]: ServerInfo_User;
  };
  notifications: Event_NotifyUser[];
  serverShutdown: Event_ServerShutdown | null;
  banUser: string;
  banHistory: {
    [userName: string]: ServerInfo_Ban[];
  };
  warnHistory: {
    [userName: string]: ServerInfo_Warning[];
  };
  warnListOptions: Response_WarnList[];
  warnUser: string;
  adminNotes: { [userName: string]: string };
  replays: { [gameId: number]: ServerInfo_ReplayMatch };
  backendDecks: Response_DeckList | null;
  downloadedDeck: { deckId: number; deck: string } | null;
  downloadedReplay: { replayId: number; replayData: Uint8Array } | null;
  gamesOfUser: { [userName: string]: { [gameId: number]: Enriched.Game } };
  registrationError: string | null;
  reports: ServerStateReports;
}

export interface ServerStateStatus {
  connectionAttemptMade: boolean;
  description: string | null;
  state: WebsocketTypes.StatusEnum;
}

export interface ServerConnectionHealth {
  missedPongs: number;
  silentForMs: number;
}

export interface ServerStateInfo {
  message: string | null;
  name: string | null;
  version: string | null;
}

export interface ServerStateLogs {
  room: ServerInfo_ChatMessage[];
  game: ServerInfo_ChatMessage[];
  chat: ServerInfo_ChatMessage[];
}

export interface ServerStateSortUsersBy extends App.SortBy {
  field: App.UserSortField;
}

// User reports and the moderator queue (Cockatrice #7091). Rows are normalized:
// `mine` and `queue` hold ids in server order (newest first; null until the
// first load) and `byId` holds the shared list rows. `details` holds the full
// report (chat log + comment thread) Command_ReportDetails returns, which the
// lists omit.
export interface ServerStateReports {
  mine: number[] | null;
  queue: number[] | null;
  queueTotalCount: number;
  byId: { [reportId: number]: ServerInfo_Report };
  details: { [reportId: number]: ServerInfo_Report };
  userInfo: { [userName: string]: Response_ReportUserInfo };
  stats: Response_ReportStats | null;
  replay: { gameId: number; replayId: number; replayData: Uint8Array } | null;
  lastNotice: { seq: number; notification: Event_NotifyUser } | null;
}
