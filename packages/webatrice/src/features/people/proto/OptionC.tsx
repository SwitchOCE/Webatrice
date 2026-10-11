import { useState } from 'react';
import {
  Eye, Gamepad2, LogIn, MessageSquare, Send, Swords, UserRound, UserRoundMinus, UserRoundPlus, VolumeX,
} from 'lucide-react';

import { AuthGuard, Button, Chip, IconButton, Panel, SeatDots, TextInput } from '@app/components';
import { Layout } from '@app/feature-wrappers/layout';
import { useAppSelector } from '@app/store';
import { cx } from '@app/utils';

import type { PersonRow } from '../peopleGroups';
import { activityText, bannerHint, useFriendsModel, type OnlineFriend } from './model';
import { ActivityLine, Disclosure, IgnoredList, MyGameBanner, NameLine, PresenceAvatar } from './parts';

function ListRow({
  person,
  selected,
  onSelect,
  sub,
  unread,
}: {
  person: PersonRow;
  selected: boolean;
  onSelect: () => void;
  sub?: React.ReactNode;
  unread?: number;
}) {
  return (
    <li>
      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        className={cx(
          'flex w-full items-center gap-2.5 rounded-ui px-2.5 text-left',
          sub ? 'py-1.5' : 'py-1',
          selected ? 'bg-accent/15' : 'hover:bg-bg-elevated',
          'focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent',
        )}
      >
        <PresenceAvatar name={person.name} online={person.online} size={sub ? 32 : 22} ring={selected ? 'border-bg-elevated' : undefined} />
        <span className="min-w-0 flex-1">
          <span className={cx('block truncate', sub ? 'text-[13px] font-semibold text-text-primary' : 'text-[12.5px] text-text-secondary')}>
            {person.name}
          </span>
          {sub}
        </span>
        {unread ? (
          <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-on-accent">
            {unread}
          </span>
        ) : null}
      </button>
    </li>
  );
}

function Detail({ person, friend, isBuddy, myGame }: {
  person: PersonRow;
  friend?: OnlineFriend;
  isBuddy: boolean;
  myGame: ReturnType<typeof useFriendsModel>['myGame'];
}) {
  const messages = useAppSelector((state) => state.server.messages[person.name] ?? []);
  const activity = friend?.activity;
  const game = activity && (activity.kind === 'waiting' || activity.kind === 'playing') ? activity : null;
  const ageDays = Math.round(Number(person.user.accountageSecs ?? 0) / 86400);
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-gap overflow-y-auto">
      <Panel flush className="shrink-0">
        <div className="flex items-center gap-4 px-5 py-4">
          <PresenceAvatar name={person.name} online={person.online} size={64} />
          <div className="min-w-0 flex-1">
            <NameLine person={person} className="font-display text-[20px]" />
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-text-muted">
              {isBuddy && <Chip tone="accent">Buddy</Chip>}
              <Chip tone={person.online ? 'success' : 'neutral'}>{person.online ? 'Online' : 'Offline'}</Chip>
              {ageDays > 0 && <span>Account {ageDays} days old</span>}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-border-subtle px-5 py-3">
          <Button variant="primary" icon={<MessageSquare size={14} />} disabled={!person.online}>Message</Button>
          {myGame && <Button icon={<Send size={14} />} disabled={!person.online}>Invite to my game</Button>}
          <Button icon={<UserRound size={14} />}>Profile</Button>
          <span className="flex-1" />
          {isBuddy
            ? <Button variant="ghost" icon={<UserRoundMinus size={14} />}>Remove buddy</Button>
            : <Button variant="ghost" icon={<UserRoundPlus size={14} />}>Add buddy</Button>}
          <Button variant="ghost" icon={<VolumeX size={14} />}>Ignore</Button>
        </div>
      </Panel>

      <Panel title="Right now" flush className="shrink-0">
        {game ? (
          <div className="flex items-center gap-4 px-5 py-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-ui bg-bg-elevated text-text-secondary">
              <Swords size={20} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] font-semibold text-text-primary">{game.game.info.description}</div>
              <div className="mt-0.5 flex items-center gap-2 text-[12px] text-text-muted">
                <span>{game.room}</span>
                <span>·</span>
                <SeatDots taken={game.game.info.playerCount} max={game.game.info.maxPlayers} size={7} />
                <span>{game.game.info.playerCount}/{game.game.info.maxPlayers}</span>
                <span>·</span>
                <span>{game.kind === 'playing' ? `started ${game.minutes} min ago` : 'waiting for players'}</span>
                {game.game.info.spectatorsCount > 0 && <span>· {game.game.info.spectatorsCount} watching</span>}
              </div>
            </div>
            {game.kind === 'waiting'
              ? <Button variant="primary" icon={<LogIn size={14} />}>Join</Button>
              : <Button icon={<Eye size={14} />} disabled={!game.canWatch}>{game.canWatch ? 'Watch' : 'No spectators'}</Button>}
          </div>
        ) : (
          <p className="px-5 py-4 text-[13px] text-text-muted">
            {person.online ? activityText(activity ?? { kind: 'unknown' }) : 'Offline. Messages can only reach players who are online.'}
          </p>
        )}
      </Panel>

      <Panel title="Conversation" count={messages.length} flush className="min-h-[160px] flex-1" bodyClassName="flex flex-col">
        {messages.length === 0 ? (
          <p className="px-5 py-4 text-[13px] text-text-muted">No messages with {person.name} this session.</p>
        ) : (
          <ul className="flex flex-col gap-1.5 px-5 py-3">
            {messages.map((m, i) => (
              <li key={i} className={cx('max-w-[70%] rounded-ui-lg px-3 py-1.5 text-[13px]', m.senderName === person.name
                ? 'self-start bg-bg-elevated text-text-primary'
                : 'self-end bg-accent text-on-accent')}
              >
                {m.message}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto border-t border-border-subtle px-4 py-2.5">
          <TextInput icon={null} placeholder={person.online ? `Message ${person.name}` : `${person.name} is offline`} aria-label="Message" disabled={!person.online} />
        </div>
      </Panel>
    </div>
  );
}

export default function OptionC() {
  const { people, friends, myGame, unread } = useFriendsModel();
  const [selected, setSelected] = useState<string>(
    friends.find((f) => unread[f.name])?.name ?? friends[0]?.name ?? people.offlineBuddies[0]?.name ?? '',
  );
  const all = [...friends, ...people.offlineBuddies, ...people.othersOnline];
  const person = all.find((p) => p.name === selected);
  const friend = friends.find((f) => f.name === selected);
  const isBuddy = friends.some((f) => f.name === selected) || people.offlineBuddies.some((p) => p.name === selected);

  return (
    <Layout>
      <AuthGuard />
      <h1 className="sr-only">People</h1>
      <div className="grid h-full min-h-0 grid-cols-[340px_minmax(0,1fr)] gap-gap p-pad xl:grid-cols-[380px_minmax(0,1fr)]">
        <Panel title="People" count={`${friends.length} of ${people.buddyCount} buddies online`} flush bodyClassName="flex min-h-0 flex-col">
          <div className="flex shrink-0 items-center gap-2 px-3 pt-3">
            <TextInput placeholder="Search or add by name" aria-label="Search people" wrapperClassName="flex-1" />
            <IconButton label="Add buddy"><UserRoundPlus size={15} /></IconButton>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-1.5 pb-2 pt-2">
            <h3 className="px-2.5 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted">
              Online buddies · {friends.length}
            </h3>
            {friends.length === 0 && (
              <p className="px-2.5 py-2 text-[12.5px] text-text-muted">
                {people.buddyCount === 0 ? 'No buddies yet. Search a name above, or add someone from Everyone else online.' : 'None of your buddies are online.'}
              </p>
            )}
            <ul>
              {friends.map((f) => (
                <ListRow
                  key={f.name}
                  person={f}
                  selected={f.name === selected}
                  onSelect={() => setSelected(f.name)}
                  unread={unread[f.name]}
                  sub={<ActivityLine activity={f.activity} className="text-[11.5px]" />}
                />
              ))}
            </ul>
            {people.offlineBuddies.length > 0 && <Disclosure label="Offline buddies" count={people.offlineBuddies.length} defaultOpen className="mt-2">
              <ul>
                {people.offlineBuddies.map((p) => (
                  <ListRow key={p.name} person={p} selected={p.name === selected} onSelect={() => setSelected(p.name)} />
                ))}
              </ul>
            </Disclosure>}
            <Disclosure label="Everyone else online" count={people.othersOnline.length} className="mt-1">
              <ul>
                {people.othersOnline.map((p) => (
                  <ListRow key={p.name} person={p} selected={p.name === selected} onSelect={() => setSelected(p.name)} />
                ))}
              </ul>
            </Disclosure>
          </div>
          <div className="shrink-0 border-t border-border-subtle px-1.5 py-1">
            <Disclosure label="Ignored" count={people.ignored.length} small>
              <div className="max-h-[180px] overflow-y-auto"><IgnoredList people={people.ignored} /></div>
            </Disclosure>
          </div>
        </Panel>
        <div className="flex min-h-0 flex-col gap-gap">
          {myGame && <MyGameBanner game={myGame} hint={bannerHint(friends.length, people.buddyCount)} />}
          {person ? <Detail person={person} friend={friend} isBuddy={isBuddy} myGame={myGame} /> : (
            <Panel className="flex-1">
              <div className="flex flex-1 flex-col items-center justify-center gap-2 p-10 text-center text-text-muted">
                <Gamepad2 size={28} aria-hidden />
                <p className="text-[13px]">Pick someone on the left to see what they are playing and reach them.</p>
              </div>
            </Panel>
          )}
        </div>
      </div>
    </Layout>
  );
}
