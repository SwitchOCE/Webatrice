import { useState } from 'react';
import { UserRoundPlus } from 'lucide-react';

import { AuthGuard, Button, IconButton, PageTitle, Panel, TextInput } from '@app/components';
import { Layout } from '@app/feature-wrappers/layout';
import { cx } from '@app/utils';

import { bannerHint, useFriendsModel } from './model';
import {
  ActivityLine, CompactPerson, Disclosure, FriendActions, IgnoredList, MyGameBanner, NameLine, PresenceAvatar,
} from './parts';

export default function OptionA() {
  const { people, friends, myGame, unread } = useFriendsModel();
  const [filter, setFilter] = useState('');
  const needle = filter.trim().toLowerCase();
  const offline = people.offlineBuddies.filter((p) => !needle || p.name.toLowerCase().includes(needle));
  const time = new Intl.DateTimeFormat('en-GB', { timeStyle: 'short' });

  return (
    <Layout>
      <AuthGuard />
      <div className="flex h-full min-h-0 flex-col">
        <PageTitle
          title="People"
          subtitle={`${friends.length} of ${people.buddyCount} buddies online`}
          actions={(
            <form className="flex items-center gap-2" onSubmit={(e) => e.preventDefault()}>
              <TextInput icon={null} placeholder="Add a buddy by name" aria-label="Add a buddy by name" wrapperClassName="w-[220px]" />
              <Button type="submit" variant="primary" icon={<UserRoundPlus size={14} />}>Add buddy</Button>
            </form>
          )}
        />
        <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_320px] gap-gap px-pad pb-pad xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="flex min-h-0 flex-col gap-gap">
            {myGame && <MyGameBanner game={myGame} hint={bannerHint(friends.length, people.buddyCount)} />}
            <Panel title="Online now" count={friends.length} flush className="shrink-0">
              {friends.length === 0 ? (
                <p className="px-pad py-5 text-center text-[12.5px] text-text-muted">
                  {people.buddyCount === 0
                    ? 'No buddies yet. Add the players you play with, by name above or with + in Everyone else online. They show up here, with their games, when they sign in.'
                    : 'None of your buddies are online. They appear here the moment they sign in.'}
                </p>
              ) : (
                <ul className="divide-y divide-border-subtle">
                  {friends.map((friend) => (
                    <li key={friend.name} className="flex items-center gap-3 px-pad py-2.5 hover:bg-bg-elevated/50">
                      <PresenceAvatar name={friend.name} online size={40} />
                      <span className="min-w-0 flex-1">
                        <NameLine person={friend} className="text-[14px]" />
                        <ActivityLine activity={friend.activity} className="mt-0.5" />
                      </span>
                      <FriendActions friend={friend} myGame={myGame} unread={unread[friend.name] ?? 0} />
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
            {people.offlineBuddies.length > 0 && <Panel
              title="Offline buddies"
              count={people.offlineBuddies.length}
              flush
              className="min-h-0 flex-1"
              bodyClassName="flex min-h-0 flex-col"
              actions={(
                <TextInput
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder="Filter buddies"
                  aria-label="Filter offline buddies"
                  wrapperClassName="w-[200px]"
                />
              )}
            >
              <ul className="min-h-0 flex-1 overflow-y-auto px-1.5 py-1.5 [column-gap:0.5rem] [columns:3]">
                {offline.map((person) => (
                  <CompactPerson key={person.name} person={person} />
                ))}
              </ul>
            </Panel>}
          </div>

          <div className="flex min-h-0 flex-col gap-gap">
            <Panel title="Conversations" count={people.conversations.length} flush className="shrink-0">
              {people.conversations.length === 0 && (
                <p className="px-pad py-4 text-[12.5px] text-text-muted">Private messages from this session appear here.</p>
              )}
              <ul className="px-1.5 py-1.5">
                {people.conversations.map((c) => (
                  <li key={c.name}>
                    <button
                      type="button"
                      className={cx(
                        'flex w-full items-center gap-2.5 rounded-ui px-2.5 py-1.5 text-left hover:bg-bg-elevated',
                        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent',
                      )}
                    >
                      <PresenceAvatar name={c.name} online={c.online} size={28} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className={cx('truncate text-[13px] text-text-primary', unread[c.name] ? 'font-bold' : 'font-semibold')}>{c.name}</span>
                          <span className="ml-auto text-[11px] tabular-nums text-text-muted">{time.format(c.lastTime)}</span>
                        </span>
                        <span className={cx('block truncate text-[12px]', unread[c.name] ? 'text-text-primary' : 'text-text-muted')}>
                          {c.lastFromSelf && <span className="text-text-muted">You: </span>}{c.lastText}
                        </span>
                      </span>
                      {unread[c.name] ? (
                        <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-on-accent">
                          {unread[c.name]}
                        </span>
                      ) : null}
                    </button>
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel title="Everyone else online" count={people.othersOnline.length} flush className="min-h-0 flex-1" bodyClassName="flex min-h-0 flex-col">
              <div className="shrink-0 px-3 pt-2.5">
                <TextInput placeholder="Find a player" aria-label="Find an online player" />
              </div>
              <ul className="min-h-0 flex-1 overflow-y-auto px-1.5 py-1.5">
                {people.othersOnline.map((person) => (
                  <CompactPerson
                    key={person.name}
                    person={person}
                    action={<IconButton size="sm" label={`Add ${person.name} to buddies`}><UserRoundPlus size={13} /></IconButton>}
                  />
                ))}
              </ul>
            </Panel>
            <Disclosure label="Ignored" count={people.ignored.length} small className="shrink-0 rounded-ui-lg border border-border-subtle bg-bg-surface">
              <IgnoredList people={people.ignored} />
            </Disclosure>
          </div>
        </div>
      </div>
    </Layout>
  );
}
