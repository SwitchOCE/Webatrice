import { act, screen } from '@testing-library/react';
import { create } from '@bufbuild/protobuf';
import {
  Event_RoomSay_RoomMessageType,
  Event_RoomSaySchema,
  ServerInfo_User_UserLevelFlag as Level,
} from '@cockatrice/sockatrice/generated';
import type { Message } from '@cockatrice/datatrice';

import { connectedState, makeUser, renderWithProviders } from '../../../__test-utils__';
import { getSettings, settingsStore } from '../../../hooks/useSettings';
import type { Preferences } from '../../../types';
import RoomChat from './RoomChat';

const say = (name: string, text: string, messageType = Event_RoomSay_RoomMessageType.UserMessage): Message => ({
  ...create(Event_RoomSaySchema, { name, message: `${name}: ${text}`, messageType }),
  timeReceived: 0,
});

const users = {
  member: makeUser({ name: 'member', userLevel: Level.IsUser | Level.IsRegistered }),
  guest: makeUser({ name: 'guest', userLevel: Level.IsUser }),
  mod: makeUser({ name: 'mod', userLevel: Level.IsUser | Level.IsRegistered | Level.IsModerator }),
};

const messages: Message[] = [
  {
    ...create(Event_RoomSaySchema, { message: '[1 Jan] old: earlier', messageType: Event_RoomSay_RoomMessageType.ChatHistory }),
    timeReceived: 0,
  },
  say('member', 'hello @TestUser'),
  say('guest', 'guest says hi'),
  say('mod', '@/all restart soon'),
];

const setPreferences = async (patch: Partial<Preferences>) => {
  const settings = await getSettings();
  Object.assign(settings, patch);
  settingsStore.setValue(settings);
};

const renderChat = (state = connectedState) =>
  renderWithProviders(<RoomChat roomName="Main" messages={messages} users={users} onSay={vi.fn()} />, {
    preloadedState: state,
  });

describe('RoomChat', () => {
  beforeEach(async () => {
    settingsStore.reset();
    await getSettings();
  });

  it('shows history and every sender by default, highlighting the reader’s mention and a moderator’s @/all', () => {
    renderChat();

    expect(screen.getByText(/earlier/)).toBeInTheDocument();
    expect(screen.getByText(/guest says hi/)).toBeInTheDocument();
    expect(screen.getByText('@TestUser').tagName).toBe('MARK');
    expect(screen.getByText('@/all').tagName).toBe('MARK');
  });

  it('hides join history when room history is off', async () => {
    await setPreferences({ roomHistory: false });
    renderChat();

    expect(screen.queryByText(/earlier/)).not.toBeInTheDocument();
    expect(screen.getByText(/guest says hi/)).toBeInTheDocument();
  });

  it('hides unregistered senders when asked', async () => {
    await setPreferences({ ignoreUnregisteredUsers: true });
    renderChat();

    expect(screen.queryByText(/guest says hi/)).not.toBeInTheDocument();
    expect(screen.getByText(/hello/)).toBeInTheDocument();
  });

  it('hides senders on the ignore list', () => {
    renderChat({
      ...connectedState,
      server: { ...connectedState.server!, ignoreList: { guest: users.guest } },
    });

    expect(screen.queryByText(/guest says hi/)).not.toBeInTheDocument();
  });

  it('follows a preference change while open', async () => {
    renderChat();
    expect(screen.getByText('@TestUser').tagName).toBe('MARK');

    await act(async () => {
      await setPreferences({ chatMention: false });
    });

    expect(screen.queryByText('@TestUser')).not.toBeInTheDocument();
    expect(screen.getByText(/hello @TestUser/)).toBeInTheDocument();
  });
});
