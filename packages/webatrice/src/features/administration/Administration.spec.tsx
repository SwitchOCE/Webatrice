import { act, fireEvent, screen, within } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import type { Mock } from 'vitest';

import { setAdminLocked } from '@app/hooks';
import { server } from '@cockatrice/datatrice';
import { Response_ResponseCode, ServerInfo_User_UserLevelFlag } from '@cockatrice/sockatrice/generated';

import { connectedState, createMockWebClient, makeUser, renderWithProviders } from '../../__test-utils__';
import Administration from './Administration';

const { IsRegistered, IsModerator, IsAdmin } = ServerInfo_User_UserLevelFlag;

function stateFor(userLevel: number) {
  return {
    ...connectedState,
    server: { ...(connectedState.server as any), user: makeUser({ name: 'staff', userLevel }) },
  };
}

function setup(userLevel = IsRegistered | IsModerator | IsAdmin) {
  const webClient = createMockWebClient();
  const utils = renderWithProviders(<Administration />, {
    preloadedState: stateFor(userLevel),
    route: '/administration',
    webClient,
  });
  return { ...utils, webClient };
}

const button = (name: RegExp) => screen.getByRole('button', { name });

beforeEach(() => {
  setAdminLocked(false);
});

describe('Administration permissions', () => {
  it('enables both groups for an admin', () => {
    setup();
    expect(button(/admin\.updateServerMessage/)).toBeEnabled();
    expect(button(/admin\.shutdownServer/)).toBeEnabled();
    expect(button(/admin\.reloadConfig/)).toBeEnabled();
    expect(screen.getByRole('textbox', { name: /moderator\.userToActivate/ })).toBeEnabled();
  });

  it('keeps the server administration group disabled for a moderator who is not an admin', () => {
    setup(IsRegistered | IsModerator);
    expect(button(/admin\.updateServerMessage/)).toBeDisabled();
    expect(button(/admin\.shutdownServer/)).toBeDisabled();
    expect(button(/admin\.reloadConfig/)).toBeDisabled();
    expect(screen.getByRole('textbox', { name: /moderator\.replayId/ })).toBeEnabled();
  });

  it('sends a plain user back to the server page', () => {
    renderWithProviders(
      <Routes>
        <Route path="/server" element={<div>server-page</div>} />
        <Route path="/administration" element={<Administration />} />
      </Routes>,
      { preloadedState: stateFor(IsRegistered), route: '/administration', webClient: createMockWebClient() },
    );
    expect(screen.getByText('server-page')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /admin\.updateServerMessage/ })).not.toBeInTheDocument();
  });
});

describe('Administration lock', () => {
  it('starts unlocked and Lock disables every function until Unlock', () => {
    setup();
    expect(button(/button\.unlock/)).toBeDisabled();

    fireEvent.click(button(/button\.lock$/));
    expect(button(/admin\.updateServerMessage/)).toBeDisabled();
    expect(screen.getByRole('textbox', { name: /moderator\.replayId/ })).toBeDisabled();
    expect(button(/button\.lock$/)).toBeDisabled();

    fireEvent.click(button(/button\.unlock/));
    expect(button(/admin\.updateServerMessage/)).toBeEnabled();
  });
});

describe('Administration server functions', () => {
  it('sends Command_UpdateServerMessage and Command_ReloadConfig', () => {
    const { webClient } = setup();
    fireEvent.click(button(/admin\.updateServerMessage/));
    fireEvent.click(button(/admin\.reloadConfig/));
    expect(webClient.request.admin.updateServerMessage).toHaveBeenCalledTimes(1);
    expect(webClient.request.admin.reloadConfig).toHaveBeenCalledTimes(1);
  });

  it('acknowledges a server message update with a toast', () => {
    const { store } = setup();
    act(() => {
      store.dispatch(server.Actions.updateServerMessage());
    });
    expect(screen.getByText('Administration.result.serverMessageUpdated')).toBeInTheDocument();
  });

  it('shuts down with the reason and minutes from the dialog (default 5)', async () => {
    const { webClient } = setup();
    fireEvent.click(button(/admin\.shutdownServer/));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/shutdown\.reason/), { target: { value: 'maintenance' } });

    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: /shutdown\.confirm/ }));
    });

    expect(webClient.request.admin.shutdownServer).toHaveBeenCalledWith('maintenance', 5);
  });

  it('rejects shutdown minutes outside 0..999', async () => {
    const { webClient } = setup();
    fireEvent.click(button(/admin\.shutdownServer/));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/shutdown\.minutes/), { target: { value: '1000' } });

    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: /shutdown\.confirm/ }));
    });

    expect(webClient.request.admin.shutdownServer).not.toHaveBeenCalled();
    expect(within(dialog).getByText('Administration.validation.minutes')).toBeInTheDocument();
  });
});

describe('Administration moderator functions', () => {
  it('grants replay access as the logged-in moderator and reports success', async () => {
    const { webClient } = setup();
    const grantButton = button(/moderator\.grantReplayAccess/);
    expect(grantButton).toBeDisabled();

    fireEvent.change(screen.getByRole('textbox', { name: /moderator\.replayId/ }), { target: { value: '42' } });
    await act(async () => {
      fireEvent.click(grantButton);
    });

    const grant = webClient.request.moderator.grantReplayAccess as Mock;
    expect(grant).toHaveBeenCalledWith(42, 'staff', expect.any(Function), expect.any(Function));
    act(() => grant.mock.calls[0][2]());
    expect(screen.getByText('Administration.result.replayAccessGranted')).toBeInTheDocument();
  });

  it('explains an unknown replay id', async () => {
    const { webClient } = setup();
    fireEvent.change(screen.getByRole('textbox', { name: /moderator\.replayId/ }), { target: { value: '7' } });
    await act(async () => {
      fireEvent.click(button(/moderator\.grantReplayAccess/));
    });
    const grant = webClient.request.moderator.grantReplayAccess as Mock;
    act(() => grant.mock.calls[0][3](Response_ResponseCode.RespContextError));
    expect(screen.getByText('Administration.result.replayIdInvalid')).toBeInTheDocument();
  });

  it('does not send a non-numeric replay id', async () => {
    const { webClient } = setup();
    fireEvent.change(screen.getByRole('textbox', { name: /moderator\.replayId/ }), { target: { value: 'abc' } });
    await act(async () => {
      fireEvent.click(button(/moderator\.grantReplayAccess/));
    });
    expect(webClient.request.moderator.grantReplayAccess).not.toHaveBeenCalled();
  });

  it.each([
    [Response_ResponseCode.RespNameNotFound, 'Administration.result.activateNameInvalid'],
    [Response_ResponseCode.RespActivationFailed, 'Administration.result.activateAlreadyActive'],
    [Response_ResponseCode.RespInternalError, 'Administration.result.activateInternalError'],
  ])('force-activates a trimmed user name and explains response code %i', async (code, message) => {
    const { webClient } = setup();
    fireEvent.change(screen.getByRole('textbox', { name: /moderator\.userToActivate/ }), { target: { value: ' newbie ' } });
    await act(async () => {
      fireEvent.click(button(/moderator\.forceActivateUser/));
    });
    const activate = webClient.request.moderator.forceActivateUser as Mock;
    expect(activate).toHaveBeenCalledWith('newbie', 'staff', expect.any(Function), expect.any(Function));
    act(() => activate.mock.calls[0][3](code));
    expect(screen.getByText(message)).toBeInTheDocument();
  });
});
