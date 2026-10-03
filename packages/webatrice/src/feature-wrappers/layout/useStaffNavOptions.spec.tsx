import { ReactNode } from 'react';
import { renderHook } from '@testing-library/react';
import { combineReducers } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { createStore } from '@cockatrice/datatrice';
import { ServerInfo_User_UserLevelFlag } from '@cockatrice/sockatrice/generated';

import { rootReducerMap, type RootState } from '../../store';
import { connectedState, makeUser } from '../../__test-utils__';
import { useStaffNavOptions } from './useStaffNavOptions';

const { IsRegistered, IsModerator, IsAdmin, IsDeveloper, IsJudge } = ServerInfo_User_UserLevelFlag;
const V30 = '3.0.0 (2024-01-01)';
const V31 = '3.1.0 (2026-01-01)';

function labelsFor(userLevel: number, version: string): string[] {
  const store = createStore<RootState>({
    reducer: combineReducers(rootReducerMap) as never,
    preloadedState: {
      ...connectedState,
      server: {
        ...(connectedState.server as any),
        info: { message: null, name: 'Servatrice', version },
        user: makeUser({ userLevel }),
      },
    },
  });
  const wrapper = ({ children }: { children: ReactNode }) => <Provider store={store}>{children}</Provider>;
  return renderHook(() => useStaffNavOptions(), { wrapper }).result.current.map((option) => option.label);
}

describe('useStaffNavOptions', () => {
  it('offers nothing to a plain user or a judge', () => {
    expect(labelsFor(IsRegistered, V31)).toEqual([]);
    expect(labelsFor(IsRegistered | IsJudge, V31)).toEqual([]);
  });

  it('offers moderators the desktop staff tabs in desktop order on a 3.1 server', () => {
    expect(labelsFor(IsRegistered | IsModerator, V31)).toEqual(['Administration', 'Logs', 'Card Art Rules', 'Moderation']);
  });

  it('offers admins the same tabs as moderators (the admin group is gated on the page)', () => {
    expect(labelsFor(IsRegistered | IsModerator | IsAdmin, V31)).toEqual(['Administration', 'Logs', 'Card Art Rules', 'Moderation']);
  });

  it('hides the 3.1-only tabs on a 3.0 server', () => {
    expect(labelsFor(IsRegistered | IsModerator | IsAdmin, V30)).toEqual(['Administration', 'Logs']);
    expect(labelsFor(IsRegistered | IsDeveloper, V30)).toEqual([]);
  });

  it('offers developers the Developer tab, after the moderator tabs when they hold both roles', () => {
    expect(labelsFor(IsRegistered | IsDeveloper, V31)).toEqual(['Developer']);
    expect(labelsFor(IsRegistered | IsModerator | IsDeveloper, V31).at(-1)).toBe('Developer');
  });
});
