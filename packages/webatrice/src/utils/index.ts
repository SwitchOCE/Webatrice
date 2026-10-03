export { cx } from './cx';
export type { CxArg } from './cx';
export { DefaultHosts, getHostPort } from './HostService';
export { toBcp47 } from './locale';
export {
  GAME_LINK_REGEX,
  containsGameLink,
  gameLinkServer,
  isSameServerHost,
  makeGameJoinLink,
  parseGameJoinLink,
} from './gameLink';
export type { GameJoinLink, GameJoinLinkError, ParsedGameJoinLink } from './gameLink';
