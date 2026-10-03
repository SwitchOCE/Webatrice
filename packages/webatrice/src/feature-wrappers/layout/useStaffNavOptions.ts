import { useMemo } from 'react';

import { server, ServerCapability } from '@cockatrice/datatrice';
import { useAppSelector } from '@app/store';
import { RouteEnum } from '@app/types';

export interface StaffNavOption {
  label: string;
  route: RouteEnum;
}

/**
 * Staff destinations, in desktop's Tabs-menu order (TabSupervisor::start):
 * moderators get Administration, Logs, Card Art Rules and Moderation; developers
 * get Developer. 3.1-only pages are left out on servers that cannot serve them.
 */
export function useStaffNavOptions(): StaffNavOption[] {
  const isModerator = useAppSelector(server.Selectors.getIsUserModerator);
  const isDeveloper = useAppSelector(server.Selectors.getIsUserDeveloper);
  const cardArt = useAppSelector((state) => server.Selectors.supports(state, ServerCapability.CARD_ART));
  const moderationTools = useAppSelector((state) => server.Selectors.supports(state, ServerCapability.MODERATION_TOOLS));
  const developerRole = useAppSelector((state) => server.Selectors.supports(state, ServerCapability.DEVELOPER_ROLE));

  return useMemo(() => {
    const options: StaffNavOption[] = [];
    if (isModerator) {
      options.push({ label: 'Administration', route: RouteEnum.ADMINISTRATION });
      options.push({ label: 'Logs', route: RouteEnum.LOGS });
      if (cardArt) {
        options.push({ label: 'Card Art Rules', route: RouteEnum.CARD_ART_RULES });
      }
      if (moderationTools) {
        options.push({ label: 'Moderation', route: RouteEnum.MODERATION });
      }
    }
    if (isDeveloper && developerRole) {
      options.push({ label: 'Developer', route: RouteEnum.DEVELOPER });
    }
    return options;
  }, [isModerator, isDeveloper, cardArt, moderationTools, developerRole]);
}
