import { fireEvent, screen } from '@testing-library/react';
import { ServerInfo_User_UserLevelFlag } from '@cockatrice/sockatrice/generated';
import { useLocation } from 'react-router-dom';

import { connectedState, makeUser, renderWithProviders } from '../../__test-utils__';
import type { RootState } from '../../store';
import { RouteEnum } from '@app/types';

import { ShellLifecycleProvider, type ShellLifecycle } from './ShellLifecycleContext';
import TopBar from './TopBar';

const OWNER_KEY = 'webatrice.stickyTabs.owner';
// `${serverName}::${userName}` for connectedState.
const IDENTITY = 'Test Server::testUser';

function LocationProbe() {
  return <div data-testid="location">{useLocation().pathname}</div>;
}

function renderTopBar(route: string = RouteEnum.SERVER) {
  const lifecycle: ShellLifecycle = { onIdentityChanged: vi.fn() };
  renderWithProviders(
    <ShellLifecycleProvider value={lifecycle}>
      <TopBar />
      <LocationProbe />
    </ShellLifecycleProvider>,
    { preloadedState: connectedState, route },
  );
  return lifecycle;
}

describe('TopBar shell lifecycle port', () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it('reports an identity change when the persisted owner is someone else', () => {
    window.localStorage.setItem(OWNER_KEY, 'Other Server::someoneElse');

    const lifecycle = renderTopBar();

    expect(lifecycle.onIdentityChanged).toHaveBeenCalledTimes(1);
    expect(window.localStorage.getItem(OWNER_KEY)).toBe(IDENTITY);
  });

  it('bounces off a deck route that belonged to the previous identity', () => {
    window.localStorage.setItem(OWNER_KEY, 'Other Server::someoneElse');

    renderTopBar(RouteEnum.DECKS);

    expect(screen.getByTestId('location')).toHaveTextContent(RouteEnum.SERVER);
  });

  it('does not report a change when the same identity signs in again', () => {
    window.localStorage.setItem(OWNER_KEY, IDENTITY);

    const lifecycle = renderTopBar();

    expect(lifecycle.onIdentityChanged).not.toHaveBeenCalled();
  });

  it('does not report a change on the first sign-in, and records the owner', () => {
    const lifecycle = renderTopBar();

    expect(lifecycle.onIdentityChanged).not.toHaveBeenCalled();
    expect(window.localStorage.getItem(OWNER_KEY)).toBe(IDENTITY);
  });
});

describe('TopBar report entries (#7091)', () => {
  function renderAs(version: string, userLevel: number) {
    const state = {
      ...connectedState,
      server: {
        ...(connectedState.server as RootState['server']),
        info: { message: null, name: 'Test Server', version },
        user: makeUser({ userLevel }),
      },
    };
    renderWithProviders(
      <ShellLifecycleProvider value={{ onIdentityChanged: vi.fn() }}>
        <TopBar />
        <LocationProbe />
      </ShellLifecycleProvider>,
      { preloadedState: state, route: RouteEnum.SERVER },
    );
    fireEvent.click(screen.getByRole('button', { name: /testUser/ }));
  }

  const Flag = ServerInfo_User_UserLevelFlag;

  afterEach(() => {
    window.localStorage.clear();
  });

  it('shows My Reports to a registered user on 3.1 and navigates there', () => {
    renderAs('3.1.0 ()', Flag.IsRegistered);
    expect(screen.queryByText('TopBarReports.reportQueue')).toBeNull();
    fireEvent.click(screen.getByText('TopBarReports.myReports'));
    expect(screen.getByTestId('location')).toHaveTextContent(RouteEnum.MY_REPORTS);
  });

  it('adds the Report Queue for moderators', () => {
    renderAs('3.1.0 ()', Flag.IsRegistered | Flag.IsModerator);
    fireEvent.click(screen.getByText('TopBarReports.reportQueue'));
    expect(screen.getByTestId('location')).toHaveTextContent(RouteEnum.REPORT_QUEUE);
  });

  it('shows neither on a 3.0 server', () => {
    renderAs('3.0.0 ()', Flag.IsRegistered | Flag.IsModerator);
    expect(screen.queryByText('TopBarReports.myReports')).toBeNull();
    expect(screen.queryByText('TopBarReports.reportQueue')).toBeNull();
  });
});
