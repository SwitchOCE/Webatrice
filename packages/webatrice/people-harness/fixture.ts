import { create } from '@bufbuild/protobuf';
import { Event_UserMessageSchema, ServerInfo_RoomSchema } from '@cockatrice/sockatrice/generated';
import { makeGame, makeGameEntry, makeGameInfo, makeUser } from '@cockatrice/datatrice/testing';

const BUDDY_NAMES = [
  'Kira', 'Tomo', 'Ravi', 'Kess', 'Mei',
  'Aiden', 'Amara', 'Anouk', 'Arjun', 'Astrid', 'Bastian', 'Beatriz', 'Bjorn', 'Callum', 'Camille', 'Chidi', 'Cosmo',
  'Dagny', 'Dario', 'Delphine', 'Dmitri', 'Ebba', 'Elias', 'Emeka', 'Esme', 'Fabian', 'Farah', 'Felix', 'Freya',
  'Gael', 'Greta', 'Hamid', 'Hana', 'Henrik', 'Ilse', 'Imani', 'Ines', 'Ivo', 'Jasper', 'Jun', 'Kaito', 'Kalani',
  'Lars', 'Leila', 'Lior', 'Lucia', 'Magnus', 'Malia', 'Mateo', 'Mira', 'Nadia', 'Nils', 'Noor', 'Odile', 'Olek',
  'Oona', 'Pablo', 'Priya', 'Quinn', 'Rafael', 'Rhea', 'Rosa', 'Sanne', 'Sasha', 'Selin', 'Soren', 'Tariq', 'Thea',
  'Ugo', 'Uma', 'Valentin', 'Vera', 'Wim', 'Xenia', 'Yara', 'Yusuf', 'Zainab', 'Zeno', 'grindstone_greg',
  'manaleak_max', 'stormcrow', 'tapout_tess', 'the_real_urza', 'mox_diamond_mo', 'snapcaster_sam', 'lotus_lea',
  'counterspell_cat', 'goblin_guide', 'thraben_ted', 'zuran_orb',
];
const OTHER_ONLINE = [
  'Aldo', 'Bea_plays', 'cardboard_crack', 'DeathTouch', 'elfball', 'FaerieQueen', 'gruul_smash', 'Halvar',
  'izzet_ian', 'jund_em_all', 'karn_again', 'LifeGain_Lou', 'Mardu_Mike', 'netdecker', 'Orzhov_Olga', 'pauper_pete',
  'quietspeculation', 'Rakdos_Rae', 'sultai_sue', 'tron_tom', 'UrzaSaga', 'vial_vic', 'WillowWisp', 'xerox_xan',
  'yawgmoth_yu', 'zoo_zach', 'archmage_ana', 'brainstorm_bo', 'cascade_cy', 'delver_dee', 'eldrazi_ed',
];
const IGNORED = ['spam_bot_9000', 'salty_sam', 'rope_artist', 'all_caps_al', 'dc_dan', 'troll_toll', 'Ignored_Ingo'];
const COUNTRIES = ['gb', 'de', 'jp', 'in', 'us', 'fr', 'br', 'se', 'nl', 'es', 'ca', 'au', 'it', 'pl', 'no'];

const country = (name: string) => COUNTRIES[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % COUNTRIES.length];
const user = (name: string, userLevel = 3) => makeUser({
  name, userLevel, country: country(name), privlevel: 'NONE',
  accountageSecs: BigInt(86400 * (60 + ([...name].reduce((a, c) => a * 7 + c.charCodeAt(0), 0) % 1900))),
});

export const ONLINE_BUDDIES = ['Kira', 'Tomo', 'Ravi', 'Kess', 'Mei'];
const SELF = 'Alex';
const ROOM_GENERAL = 1;
const ROOM_COMPETITIVE = 2;
const MY_GAME_ID = 410;

export function buildPeopleState(variant: 'full' | 'empty' | 'none-online') {
  const now = Date.now();
  const self = user(SELF);
  const buddyNames = variant === 'empty' ? [] : BUDDY_NAMES;
  const onlineBuddies = variant === 'full' ? ONLINE_BUDDIES : [];
  const buddyList = Object.fromEntries(buddyNames.map((name) => [name, user(name, name === 'Kess' ? 19 : 3)]));
  const ignoreList = Object.fromEntries(IGNORED.map((name) => [name, user(name)]));
  const onlineNames = [SELF, ...onlineBuddies, ...OTHER_ONLINE, 'salty_sam'];
  const users = Object.fromEntries(onlineNames.map((name) => [name, buddyList[name] ?? ignoreList[name] ?? user(name)]));

  const kiraGame = makeGame({
    gameId: 401, roomId: ROOM_GENERAL, description: 'Modern · best of three', started: true, playerCount: 2, maxPlayers: 2,
    spectatorsAllowed: true, spectatorsCount: 3, creatorInfo: users.Kira, startTime: Math.floor(now / 1000) - 1260,
    gameTypes: [1],
  });
  const tomoGame = makeGame({
    gameId: 405, roomId: ROOM_GENERAL, description: 'Commander · casual, no infinites', started: false, playerCount: 3,
    maxPlayers: 4, spectatorsAllowed: true, creatorInfo: users.Tomo, gameTypes: [2],
  });
  const kessGame = makeGame({
    gameId: 388, roomId: ROOM_COMPETITIVE, description: 'Legacy league round 3', started: true, playerCount: 2,
    maxPlayers: 2, spectatorsAllowed: false, onlyRegistered: true, creatorInfo: user('quietspeculation'),
    startTime: Math.floor(now / 1000) - 2400, gameTypes: [3],
  });
  const myGame = makeGame({
    gameId: MY_GAME_ID, roomId: ROOM_GENERAL, description: 'Pioneer · bo3, decklists shared', started: false,
    playerCount: 1, maxPlayers: 2, spectatorsAllowed: true, creatorInfo: self, gameTypes: [4],
  });

  const gamesOfUser: Record<string, Record<number, unknown>> = {};
  const gamesOfUserRoomNames: Record<string, Record<number, string>> = {};
  const gamesOfUserStatus: Record<string, { state: 'loaded' }> = {};
  const roomNames = { [ROOM_GENERAL]: 'General room', [ROOM_COMPETITIVE]: 'Competitive' };
  const seat = (name: string, games: ReturnType<typeof makeGame>[]) => {
    gamesOfUser[name] = Object.fromEntries(games.map((g) => [g.info.gameId, g]));
    gamesOfUserRoomNames[name] = roomNames;
    gamesOfUserStatus[name] = { state: 'loaded' };
  };
  if (variant === 'full') {
    seat('Kira', [kiraGame]);
    seat('Tomo', [tomoGame]);
    seat('Kess', [kessGame]);
    seat('Ravi', []);
    seat('Mei', []);
  }

  const message = (sender: string, receiver: string, text: string, ago: number) =>
    Object.assign(create(Event_UserMessageSchema, { senderName: sender, receiverName: receiver, message: text }), {
      timeReceived: now - ago * 1000,
    });
  const messages = variant === 'full' ? {
    Kira: [
      message(SELF, 'Kira', 'gl in the league!', 1800),
      message('Kira', SELF, 'ty! on game 2 now, want to watch?', 140),
      message('Kira', SELF, 'he is on Amulet Titan lol', 95),
    ],
    Tomo: [message('Tomo', SELF, 'one seat left in the pod if you want it', 400), message(SELF, 'Tomo', 'deck check, 5 min', 380)],
    Jun: [message(SELF, 'Jun', 'trade still on for the duals?', 5400)],
  } : {};

  const room = (roomId: number, name: string, games: ReturnType<typeof makeGame>[], gametypes: Record<number, string>) => ({
    info: create(ServerInfo_RoomSchema, { roomId, name, description: name, autoJoin: roomId === ROOM_GENERAL }),
    gametypeMap: gametypes,
    order: roomId,
    games: Object.fromEntries(games.map((g) => [g.info.gameId, g])),
    users: Object.fromEntries(onlineNames.slice(0, 18).map((name) => [name, users[name]])),
  });

  return {
    server: {
      user: self,
      users,
      buddyList,
      ignoreList,
      messages,
      gamesOfUser,
      gamesOfUserRoomNames,
      gamesOfUserStatus,
    },
    rooms: {
      rooms: {
        [ROOM_GENERAL]: room(ROOM_GENERAL, 'General room', variant === 'full' ? [kiraGame, tomoGame, myGame] : [myGame], {
          1: 'Modern', 2: 'Commander', 4: 'Pioneer',
        }),
      },
      joinedRoomIds: { [ROOM_GENERAL]: true },
      joinedGameIds: { [ROOM_GENERAL]: { [MY_GAME_ID]: true } },
      messages: { [ROOM_GENERAL]: [] },
    },
    games: {
      games: {
        [MY_GAME_ID]: makeGameEntry({ info: makeGameInfo(myGame.info), hostId: 1, localPlayerId: 1, started: false }),
      },
    },
    unread: variant === 'full' ? { Kira: 2 } : {},
  };
}
