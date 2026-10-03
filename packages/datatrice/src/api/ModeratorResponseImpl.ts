import type { Store } from '@reduxjs/toolkit';
import {
  Response_ReplayDownloadByGameId,
  Response_ReportStats,
  Response_ReportUserInfo,
  Response_WarnList,
  ServerInfo_Ban,
  ServerInfo_ChatMessage,
  ServerInfo_Report,
  ServerInfo_Warning,
} from '@cockatrice/sockatrice/generated';
import type { WebsocketTypes } from '@cockatrice/sockatrice/types';

import { Actions as ServerActions } from '../store/server/server.actions';

export class ModeratorResponseImpl implements WebsocketTypes.IModeratorResponse {
  constructor(private store: Store) {}

  banFromServer(userName: string): void {
    this.store.dispatch(ServerActions.banFromServer({ userName }));
  }

  banHistory(userName: string, banHistory: ServerInfo_Ban[]): void {
    this.store.dispatch(ServerActions.banHistory({ userName, banHistory }));
  }

  viewLogs(logs: ServerInfo_ChatMessage[]): void {
    this.store.dispatch(ServerActions.viewLogs({ logs }));
  }

  warnHistory(userName: string, warnHistory: ServerInfo_Warning[]): void {
    this.store.dispatch(ServerActions.warnHistory({ userName, warnHistory }));
  }

  warnListOptions(warnList: Response_WarnList[]): void {
    this.store.dispatch(ServerActions.warnListOptions({ warnList }));
  }

  warnUser(userName: string): void {
    this.store.dispatch(ServerActions.warnUser({ userName }));
  }

  grantReplayAccess(replayId: number, moderatorName: string): void {
    this.store.dispatch(ServerActions.grantReplayAccess({ replayId, moderatorName }));
  }

  forceActivateUser(usernameToActivate: string, moderatorName: string): void {
    this.store.dispatch(ServerActions.forceActivateUser({ usernameToActivate, moderatorName }));
  }

  getAdminNotes(userName: string, notes: string): void {
    this.store.dispatch(ServerActions.getAdminNotes({ userName, notes }));
  }

  updateAdminNotes(userName: string, notes: string): void {
    this.store.dispatch(ServerActions.updateAdminNotes({ userName, notes }));
  }

  reportList(reports: ServerInfo_Report[], totalCount: number): void {
    this.store.dispatch(ServerActions.reportList({ reports, totalCount }));
  }

  reportAssigned(reportId: number): void {
    this.store.dispatch(ServerActions.reportAssigned({ reportId }));
  }

  reportResolved(reportId: number, dismissed: boolean): void {
    this.store.dispatch(ServerActions.reportResolved({ reportId, dismissed }));
  }

  reportUserInfo(info: Response_ReportUserInfo): void {
    this.store.dispatch(ServerActions.reportUserInfo({ info }));
  }

  reportStats(stats: Response_ReportStats): void {
    this.store.dispatch(ServerActions.reportStats({ stats }));
  }

  replayDownloadedByGameId(gameId: number, response: Response_ReplayDownloadByGameId): void {
    this.store.dispatch(ServerActions.reportReplayDownloaded({
      gameId,
      replayId: response.replayId,
      replayData: response.replayData,
    }));
  }
}
