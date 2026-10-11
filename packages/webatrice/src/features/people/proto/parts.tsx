import { useState, type ReactNode } from 'react';
import { ChevronDown, ChevronRight, Eye, LogIn, MessageSquare, MoreHorizontal, Send, Swords, Volume2 } from 'lucide-react';

import { Avatar, Button, IconButton, SeatDots, UserBadges } from '@app/components';
import { CountryFlag } from '@app/feature-widgets/chat-dock';
import { cx } from '@app/utils';

import type { PersonRow } from '../peopleGroups';
import { activityText, type Activity, type MyGame, type OnlineFriend } from './model';

export function PresenceAvatar({ name, online, size, ring = 'border-bg-surface' }: { name: string; online: boolean; size: number; ring?: string }) {
  return (
    <span className="relative shrink-0">
      <Avatar name={name} size={size} />
      <span
        aria-hidden
        className={cx(
          'absolute -bottom-0.5 -right-0.5 rounded-full border-2', ring, online ? 'bg-success' : 'bg-text-muted',
          size >= 40 ? 'h-3.5 w-3.5' : 'h-3 w-3',
        )}
      />
    </span>
  );
}

export function NameLine({ person, className }: { person: PersonRow; className?: string }) {
  return (
    <span className={cx('flex min-w-0 items-center gap-1.5', className)}>
      <span className="truncate font-semibold text-text-primary">{person.name}</span>
      <CountryFlag cc={person.user.country} />
      <UserBadges userLevel={person.user.userLevel} />
    </span>
  );
}

export function ActivityLine({ activity, className }: { activity: Activity; className?: string }) {
  const tone = activity.kind === 'waiting' ? 'text-success' : activity.kind === 'playing' ? 'text-info' : 'text-text-muted';
  return (
    <span className={cx('flex min-w-0 items-center gap-1.5 text-[12px]', tone, className)}>
      {activity.kind === 'waiting' && <LogIn size={12} aria-hidden className="shrink-0" />}
      {activity.kind === 'playing' && <Swords size={12} aria-hidden className="shrink-0" />}
      <span className="truncate">{activityText(activity)}</span>
      {activity.kind === 'waiting' && (
        <SeatDots taken={activity.game.info.playerCount} max={activity.game.info.maxPlayers} size={7} />
      )}
    </span>
  );
}

const UNREAD = cx(
  'absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center',
  'rounded-full bg-accent px-1 text-[10px] font-bold text-on-accent',
);

export function MessageButton({ name, unread, labelled }: { name: string; unread: number; labelled?: boolean }) {
  if (labelled) {
    return (
      <span className="relative">
        <Button size="sm" icon={<MessageSquare size={14} />} aria-label={`Message ${name}`}>Message</Button>
        {unread > 0 && <span className={UNREAD}>{unread}</span>}
      </span>
    );
  }
  return (
    <span className="relative">
      <IconButton size="sm" label={`Message ${name}`}><MessageSquare size={14} /></IconButton>
      {unread > 0 && <span className={UNREAD}>{unread}</span>}
    </span>
  );
}

export function PrimaryAction({ friend, myGame }: { friend: OnlineFriend; myGame: MyGame | null }) {
  const { activity } = friend;
  if (activity.kind === 'waiting') {
    return <Button size="sm" variant="primary" icon={<LogIn size={14} />} aria-label={`Join ${friend.name}'s game`}>Join</Button>;
  }
  if (activity.kind === 'playing' && activity.canWatch) {
    return <Button size="sm" icon={<Eye size={14} />} aria-label={`Spectate ${friend.name}'s game`}>Watch</Button>;
  }
  if (myGame && activity.kind !== 'playing') {
    return <Button size="sm" icon={<Send size={14} />} aria-label={`Invite ${friend.name} to your game`}>Invite</Button>;
  }
  return null;
}

export function MoreButton({ name }: { name: string }) {
  return <IconButton size="sm" label={`More for ${name}`}><MoreHorizontal size={15} /></IconButton>;
}

export function FriendActions({ friend, myGame, unread }: { friend: OnlineFriend; myGame: MyGame | null; unread: number }) {
  return (
    <span className="flex shrink-0 items-center gap-1.5">
      <span className="flex w-[84px] justify-end"><PrimaryAction friend={friend} myGame={myGame} /></span>
      <MessageButton name={friend.name} unread={unread} labelled />
      <MoreButton name={friend.name} />
    </span>
  );
}

export function MyGameBanner({ game, className, hint }: { game: MyGame; className?: string; hint: string }) {
  return (
    <div className={cx('flex items-center gap-3 rounded-ui-lg border border-accent/40 bg-accent-soft px-4 py-2.5', className)}>
      <Swords size={16} aria-hidden className="shrink-0 text-accent" />
      <span className="min-w-0 flex-1 truncate text-[13px] text-text-primary">
        <span className="font-semibold">You are hosting {game.description}</span>
        <span className="text-text-secondary"> · {game.taken} of {game.max} seats taken. {hint}</span>
      </span>
      <SeatDots taken={game.taken} max={game.max} size={8} />
    </div>
  );
}

export function Disclosure({
  label,
  count,
  children,
  defaultOpen = false,
  className,
  small,
}: {
  label: string;
  count: number;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
  small?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={cx(
          'flex w-full items-center gap-1.5 rounded-ui px-2.5 py-1.5 text-left',
          'hover:bg-bg-elevated focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent',
          small ? 'text-[12px] text-text-muted' : 'text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted',
        )}
      >
        {open ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}
        <span>{label}</span>
        <span className="tabular-nums">· {count}</span>
      </button>
      {open && children}
    </div>
  );
}

export function IgnoredList({ people }: { people: PersonRow[] }) {
  return (
    <ul className="px-1 pb-1">
      {people.map((person) => (
        <li key={person.name} className="flex items-center gap-2 rounded-ui px-2.5 py-1 hover:bg-bg-elevated/60">
          <Avatar name={person.name} size={20} />
          <span className="min-w-0 flex-1 truncate text-[12.5px] text-text-secondary">{person.name}</span>
          <IconButton size="sm" label={`Stop ignoring ${person.name}`}><Volume2 size={13} /></IconButton>
        </li>
      ))}
    </ul>
  );
}

export function CompactPerson({ person, action }: { person: PersonRow; action?: ReactNode }) {
  return (
    <li className="flex break-inside-avoid items-center gap-2 rounded-ui px-2.5 py-1 hover:bg-bg-elevated/60">
      <PresenceAvatar name={person.name} online={person.online} size={22} />
      <span className={cx('min-w-0 truncate text-[12.5px]', person.online ? 'text-text-primary' : 'text-text-secondary')}>
        {person.name}
      </span>
      <CountryFlag cc={person.user.country} />
      <span className="flex-1" />
      {action}
    </li>
  );
}
