import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { INVESTIGATE_USER_PARAM, useReduxEffect, userInvestigationPath, type ReduxEffectAction } from '@app/hooks';
import { server, type UserInvestigation } from '@cockatrice/datatrice';
import { useWebClient } from '@cockatrice/datatrice/react';
import type { Response_ReportUserInfo, ServerInfo_ModeratorLogin } from '@cockatrice/sockatrice/generated';
import { useAppSelector } from '@app/store';

export type InvestigationPart = 'info' | 'alts' | 'sessions';

type PartFlags = Record<InvestigationPart, boolean>;

const NONE: PartFlags = { info: false, alts: false, sessions: false };
const ALL: PartFlags = { info: true, alts: true, sessions: true };

export interface ModerationNotice {
  title: string;
  message: string;
  severity: 'info' | 'error';
}

export type ModerationConfirm = 'resetPassword' | 'removeAvatar';

/** A reset's temporary password: shown once, held only here, dropped on dismiss. */
export interface TemporaryPassword {
  userName: string;
  temporaryPassword: string;
}

export interface Moderation {
  currentUser: string;
  investigate: (userName: string) => void;
  /** The current user's lookups; a part is withheld while pending or after a failure, as desktop clears its table. */
  investigation: UserInvestigation;
  pending: PartFlags;
  failed: PartFlags;
  staffLogins: ServerInfo_ModeratorLogin[] | null;
  refreshStaffLogins: () => void;
  canResetPassword: boolean;
  confirm: ModerationConfirm | null;
  requestConfirm: (action: ModerationConfirm) => void;
  cancelConfirm: () => void;
  confirmAction: () => void;
  temporaryPassword: TemporaryPassword | null;
  dismissTemporaryPassword: () => void;
  notice: ModerationNotice | null;
  dismissNotice: () => void;
}

/** Desktop `QString::simplified()`: trim and collapse inner whitespace. */
const simplified = (value: string): string => value.replace(/\s+/g, ' ').trim();

/**
 * Desktop TabModeration: investigate a user (ReportUserInfo, GetUserSessions,
 * GetUserAlts), list staff last logins, reset a password, remove an avatar.
 * The investigated user follows the `?user=` query parameter, so
 * `useOpenUserInvestigation` from anywhere switches an open page to a new user.
 */
export function useModeration(): Moderation {
  const { t } = useTranslation();
  const webClient = useWebClient();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const requestedUser = simplified(searchParams.get(INVESTIGATE_USER_PARAM) ?? '');

  const isAdmin = useAppSelector(server.Selectors.getIsUserAdmin);
  const storedLogins = useAppSelector(server.Selectors.getModeratorLastLogins);

  const [currentUser, setCurrentUser] = useState('');
  const currentUserRef = useRef('');
  const [pending, setPending] = useState<PartFlags>(NONE);
  const [failed, setFailed] = useState<PartFlags>(NONE);
  const [staffFailed, setStaffFailed] = useState(false);
  const [confirm, setConfirm] = useState<ModerationConfirm | null>(null);
  const [temporaryPassword, setTemporaryPassword] = useState<TemporaryPassword | null>(null);
  const [notice, setNotice] = useState<ModerationNotice | null>(null);

  const stored = useAppSelector((state) => server.Selectors.getUserInvestigation(state, currentUser));

  const settle = useCallback((part: InvestigationPart, userName: string, ok: boolean) => {
    if (userName !== currentUserRef.current) {
      return;
    }
    setPending((p) => ({ ...p, [part]: false }));
    if (!ok) {
      setFailed((f) => ({ ...f, [part]: true }));
    }
  }, []);

  useReduxEffect((action: ReduxEffectAction<{ info: Response_ReportUserInfo }>) => {
    settle('info', action.payload.info.userName, true);
  }, server.Types.USER_INFO_REPORT, [settle]);
  useReduxEffect((action: ReduxEffectAction<{ userName: string }>) => {
    settle('alts', action.payload.userName, true);
  }, server.Types.USER_ALTS, [settle]);
  useReduxEffect((action: ReduxEffectAction<{ userName: string }>) => {
    settle('sessions', action.payload.userName, true);
  }, server.Types.USER_SESSIONS, [settle]);

  const runInvestigation = useCallback((userName: string) => {
    currentUserRef.current = userName;
    setCurrentUser(userName);
    setPending(ALL);
    setFailed(NONE);
    const moderator = webClient.request.moderator;
    moderator.reportUserInfo(userName, () => settle('info', userName, false));
    moderator.getUserSessions(userName, undefined, () => settle('sessions', userName, false));
    moderator.getUserAlts(userName, () => settle('alts', userName, false));
  }, [webClient, settle]);

  const refreshStaffLogins = useCallback(() => {
    setStaffFailed(false);
    webClient.request.moderator.getModeratorLastLogins(() => setStaffFailed(true));
  }, [webClient]);

  // Desktop requests the staff list once when the tab opens.
  useEffect(() => {
    refreshStaffLogins();
  }, [refreshStaffLogins]);

  // Every navigation here naming a user (the search box, or "investigate" from
  // elsewhere) runs a fresh investigation, as TabSupervisor::openTabModeration does.
  useEffect(() => {
    if (requestedUser) {
      runInvestigation(requestedUser);
    }
  }, [requestedUser, location.key, runInvestigation]);

  const investigate = (userName: string) => {
    const name = simplified(userName);
    if (name) {
      navigate(userInvestigationPath(name), { replace: true });
    }
  };

  const shown = (part: InvestigationPart) => !pending[part] && !failed[part];
  const investigation: UserInvestigation = {
    info: shown('info') ? stored?.info : undefined,
    alts: shown('alts') ? stored?.alts : undefined,
    sessions: shown('sessions') ? stored?.sessions : undefined,
  };

  const resetPassword = (userName: string) => {
    webClient.request.admin.resetUserPassword(
      userName,
      (resetName, password) => setTemporaryPassword({ userName: resetName, temporaryPassword: password }),
      () => setNotice({ title: t('Moderation.notice.errorTitle'), message: t('Moderation.notice.resetFailed'), severity: 'error' }),
    );
  };

  const removeAvatar = (userName: string) => {
    webClient.request.moderator.removeUserAvatar(
      userName,
      (removedName) => setNotice({
        title: t('Moderation.notice.avatarRemovedTitle'),
        message: t('Moderation.notice.avatarRemoved', { userName: removedName }),
        severity: 'info',
      }),
      () => setNotice({ title: t('Moderation.notice.errorTitle'), message: t('Moderation.notice.avatarFailed'), severity: 'error' }),
    );
  };

  const confirmAction = () => {
    const action = confirm;
    setConfirm(null);
    if (!currentUser) {
      return;
    }
    if (action === 'resetPassword') {
      resetPassword(currentUser);
    } else if (action === 'removeAvatar') {
      removeAvatar(currentUser);
    }
  };

  return {
    currentUser,
    investigate,
    investigation,
    pending,
    failed,
    staffLogins: staffFailed ? null : storedLogins,
    refreshStaffLogins,
    // Servatrice serves ResetUserPassword only through the admin command family.
    canResetPassword: isAdmin,
    confirm,
    requestConfirm: setConfirm,
    cancelConfirm: () => setConfirm(null),
    confirmAction,
    temporaryPassword,
    dismissTemporaryPassword: () => setTemporaryPassword(null),
    notice,
    dismissNotice: () => setNotice(null),
  };
}
