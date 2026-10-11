import { useMemo } from 'react';

import { server, type Enriched } from '@cockatrice/datatrice';
import { useAppSelector } from '@app/store';

import type { PersonRow } from '../peopleGroups';
import { usePeople, type People } from '../usePeople';

export type Activity =
  | { kind: 'waiting'; game: Enriched.Game; room: string; hosting: boolean; open: number }
  | { kind: 'playing'; game: Enriched.Game; room: string; hosting: boolean; minutes: number; canWatch: boolean }
  | { kind: 'idle' }
  | { kind: 'unknown' };

export interface OnlineFriend extends PersonRow {
  activity: Activity;
}

export interface MyGame {
  description: string;
  taken: number;
  max: number;
}

export interface FriendsModel {
  people: People;
  friends: OnlineFriend[];
  myGame: MyGame | null;
  unread: Record<string, number>;
}

const EMPTY: Record<number, string> = {};

export function activityOf(games: Enriched.Game[], roomNames: Record<number, string>, name: string, loaded: boolean): Activity {
  if (!loaded) {
    return { kind: 'unknown' };
  }
  const waiting = games.find((g) => !g.info.started && g.info.playerCount < g.info.maxPlayers);
  if (waiting) {
    return {
      kind: 'waiting', game: waiting, room: roomNames[waiting.info.roomId] ?? '',
      hosting: waiting.info.creatorInfo?.name === name, open: waiting.info.maxPlayers - waiting.info.playerCount,
    };
  }
  const playing = games[0];
  if (playing) {
    return {
      kind: 'playing', game: playing, room: roomNames[playing.info.roomId] ?? '',
      hosting: playing.info.creatorInfo?.name === name,
      minutes: playing.info.startTime ? Math.max(1, Math.round((Date.now() / 1000 - playing.info.startTime) / 60)) : 0,
      canWatch: playing.info.spectatorsAllowed,
    };
  }
  return { kind: 'idle' };
}

export function useFriendsModel(): FriendsModel {
  const people = usePeople();
  const gamesOfUser = useAppSelector((state) => state.server.gamesOfUser);
  const roomNames = useAppSelector((state) => state.server.gamesOfUserRoomNames);
  const status = useAppSelector((state) => state.server.gamesOfUserStatus);
  const games = useAppSelector((state) => state.games.games);
  const self = useAppSelector(server.Selectors.getUser);

  const friends = useMemo(() => people.onlineBuddies.map((person) => ({
    ...person,
    activity: activityOf(
      Object.values(gamesOfUser[person.name] ?? {}),
      roomNames[person.name] ?? EMPTY,
      person.name,
      status[person.name]?.state === 'loaded',
    ),
  })), [people.onlineBuddies, gamesOfUser, roomNames, status]);

  const myGame = useMemo(() => {
    const entry = Object.values(games).find((g) => !g.spectator && !g.started && g.info.creatorInfo?.name === self?.name);
    return entry ? { description: entry.info.description, taken: entry.info.playerCount, max: entry.info.maxPlayers } : null;
  }, [games, self]);

  const unread = (window as unknown as { __protoUnread?: Record<string, number> }).__protoUnread ?? {};
  return { people, friends, myGame, unread };
}

export function bannerHint(online: number, buddies: number): string {
  if (online > 0) {
    return 'Invite a buddy from the list.';
  }
  return buddies > 0 ? 'No buddies online; invite anyone from Everyone else online.' : 'Invite anyone from Everyone else online.';
}

export function activityText(activity: Activity): string {
  switch (activity.kind) {
    case 'waiting':
      return `${activity.hosting ? 'Hosting' : 'Waiting in'} “${activity.game.info.description}” in ${activity.room} · `
        + `${activity.open} seat${activity.open === 1 ? '' : 's'} open`;
    case 'playing':
      return `Playing “${activity.game.info.description}” in ${activity.room}${activity.minutes ? ` · ${activity.minutes} min` : ''}`;
    case 'idle':
      return 'Online, not in a game';
    default:
      return 'Online';
  }
}
