import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { usePushToast } from '@app/components';
import { useAdminLock, useReduxEffect } from '@app/hooks';
import { server } from '@cockatrice/datatrice';
import { useWebClient } from '@cockatrice/datatrice/react';
import { Response_ResponseCode } from '@cockatrice/sockatrice/generated';
import { useAppSelector } from '@app/store';

export interface AdministrationResult {
  severity: 'info' | 'error';
  message: string;
}

export interface Administration {
  /** Server administration group: needs IsAdmin (desktop `fullAdmin`) and the lock off. */
  adminFunctionsEnabled: boolean;
  /** Server moderator group: needs the lock off. */
  moderatorFunctionsEnabled: boolean;
  locked: boolean;
  lock: () => void;
  unlock: () => void;
  shutdownDialogOpen: boolean;
  openShutdownDialog: () => void;
  closeShutdownDialog: () => void;
  updateServerMessage: () => void;
  shutdownServer: (reason: string, minutes: number) => void;
  reloadConfig: () => void;
  grantReplayAccess: (replayId: number) => void;
  forceActivateUser: (userName: string) => void;
  result: AdministrationResult | null;
  dismissResult: () => void;
}

/**
 * Desktop TabAdmin. The tab is offered to moderators; its server administration
 * functions are enabled only for admins (`TabAdmin::fullAdmin`), and both groups
 * follow the Lock / Unlock safety toggle.
 */
export function useAdministration(): Administration {
  const { t } = useTranslation();
  const webClient = useWebClient();
  const pushToast = usePushToast();
  const isAdmin = useAppSelector(server.Selectors.getIsUserAdmin);
  const moderatorName = useAppSelector((state) => server.Selectors.getUser(state)?.name ?? '');
  const [locked, setLocked] = useAdminLock();
  const [shutdownDialogOpen, setShutdownDialogOpen] = useState(false);
  const [result, setResult] = useState<AdministrationResult | null>(null);

  // Desktop shows nothing for these three; the toast is the server's acknowledgement.
  useReduxEffect(() => {
    pushToast(t('Administration.result.serverMessageUpdated'));
  }, server.Types.UPDATE_SERVER_MESSAGE, [t, pushToast]);
  useReduxEffect(() => {
    pushToast(t('Administration.result.shutdownScheduled'));
  }, server.Types.SHUTDOWN_SERVER, [t, pushToast]);
  useReduxEffect(() => {
    pushToast(t('Administration.result.configReloaded'));
  }, server.Types.RELOAD_CONFIG, [t, pushToast]);

  const grantReplayAccess = (replayId: number) => {
    webClient.request.moderator.grantReplayAccess(
      replayId,
      moderatorName,
      () => setResult({ severity: 'info', message: t('Administration.result.replayAccessGranted') }),
      (responseCode) => setResult({
        severity: 'error',
        message: responseCode === Response_ResponseCode.RespContextError
          ? t('Administration.result.replayIdInvalid')
          : t('Administration.result.replayAccessInternalError'),
      }),
    );
  };

  const forceActivateUser = (userName: string) => {
    webClient.request.moderator.forceActivateUser(
      userName,
      moderatorName,
      () => setResult({ severity: 'info', message: t('Administration.result.userActivated') }),
      (responseCode) => {
        let message: string;
        switch (responseCode) {
          case Response_ResponseCode.RespNameNotFound:
            message = t('Administration.result.activateNameInvalid');
            break;
          case Response_ResponseCode.RespActivationFailed:
            message = t('Administration.result.activateAlreadyActive');
            break;
          default:
            message = t('Administration.result.activateInternalError');
        }
        setResult({ severity: 'error', message });
      },
    );
  };

  return {
    adminFunctionsEnabled: isAdmin && !locked,
    moderatorFunctionsEnabled: !locked,
    locked,
    lock: () => setLocked(true),
    unlock: () => setLocked(false),
    shutdownDialogOpen,
    openShutdownDialog: () => setShutdownDialogOpen(true),
    closeShutdownDialog: () => setShutdownDialogOpen(false),
    updateServerMessage: () => webClient.request.admin.updateServerMessage(),
    shutdownServer: (reason, minutes) => {
      setShutdownDialogOpen(false);
      webClient.request.admin.shutdownServer(reason, minutes);
    },
    reloadConfig: () => webClient.request.admin.reloadConfig(),
    grantReplayAccess,
    forceActivateUser,
    result,
    dismissResult: () => setResult(null),
  };
}
