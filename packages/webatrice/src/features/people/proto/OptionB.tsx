import { UserRoundPlus } from 'lucide-react';

import { AuthGuard, Avatar, Button, IconButton, TextInput } from '@app/components';
import { Layout } from '@app/feature-wrappers/layout';

import { bannerHint, useFriendsModel } from './model';
import {
  ActivityLine, CompactPerson, Disclosure, FriendActions, IgnoredList, MyGameBanner, NameLine, PresenceAvatar,
} from './parts';

function FacePile({ names, more }: { names: string[]; more: number }) {
  return (
    <span className="flex items-center gap-2">
      <span className="flex -space-x-1.5">
        {names.map((name) => (
          <span key={name} className="rounded-full ring-2 ring-bg-base"><Avatar name={name} size={22} /></span>
        ))}
      </span>
      <span className="text-[12px] text-text-muted">{names.slice(0, 2).join(', ')} and {more} more</span>
    </span>
  );
}

export default function OptionB() {
  const { people, friends, myGame, unread } = useFriendsModel();

  return (
    <Layout>
      <AuthGuard />
      <div className="h-full min-h-0 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[880px] flex-col gap-4 px-pad pb-10 pt-5">
          <header className="flex items-end gap-3">
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-[22px] font-semibold text-text-primary">People</h1>
              <p className="text-[12.5px] text-text-muted">
                {friends.length} of {people.buddyCount} buddies online · {people.othersOnline.length} other players on Rooster Ranges
              </p>
            </div>
          </header>
          <form className="flex items-center gap-2" onSubmit={(e) => e.preventDefault()}>
            <TextInput
              placeholder="Search buddies and online players, or type a name to add"
              aria-label="Search people"
              wrapperClassName="flex-1"
            />
            <Button type="submit" icon={<UserRoundPlus size={14} />}>Add buddy</Button>
          </form>

          {myGame && <MyGameBanner game={myGame} hint={bannerHint(friends.length, people.buddyCount)} />}

          <section aria-labelledby="online-h">
            <h2 id="online-h" className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted">
              <span className="h-2 w-2 rounded-full bg-success" aria-hidden />
              Buddies online · {friends.length}
            </h2>
            {friends.length === 0 ? (
              <p className="rounded-ui-lg border border-dashed border-border-strong px-pad py-6 text-center text-[13px] text-text-muted">
                {people.buddyCount === 0
                  ? 'No buddies yet. Search for a player above or open Everyone else online and add the people you play with.'
                  : 'None of your buddies are online right now.'}
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {friends.map((friend) => (
                  <li
                    key={friend.name}
                    className="flex items-center gap-3.5 rounded-ui-lg border border-border-subtle bg-bg-surface px-4 py-3 shadow-panel"
                  >
                    <PresenceAvatar name={friend.name} online size={44} />
                    <span className="min-w-0 flex-1">
                      <NameLine person={friend} className="text-[15px]" />
                      <ActivityLine activity={friend.activity} className="mt-1 text-[12.5px]" />
                    </span>
                    <FriendActions friend={friend} myGame={myGame} unread={unread[friend.name] ?? 0} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          {people.offlineBuddies.length > 0 && <section className="rounded-ui-lg border border-border-subtle bg-bg-surface">
            <Disclosure label="Offline buddies" count={people.offlineBuddies.length} className="px-2 py-1.5">
              <ul className="max-h-[340px] overflow-y-auto pb-1 [column-gap:0.5rem] [columns:3]">
                {people.offlineBuddies.map((person) => <CompactPerson key={person.name} person={person} />)}
              </ul>
            </Disclosure>
            <div className="-mt-1 px-5 pb-2.5">
              <FacePile names={people.offlineBuddies.slice(0, 5).map((p) => p.name)} more={people.offlineBuddies.length - 2} />
            </div>
          </section>}

          <section className="rounded-ui-lg border border-border-subtle bg-bg-surface">
            <Disclosure label="Everyone else online" count={people.othersOnline.length} className="px-2 py-1.5">
              <ul className="max-h-[340px] overflow-y-auto pb-1 [column-gap:0.5rem] [columns:2]">
                {people.othersOnline.map((person) => (
                  <CompactPerson
                    key={person.name}
                    person={person}
                    action={<IconButton size="sm" label={`Add ${person.name} to buddies`}><UserRoundPlus size={13} /></IconButton>}
                  />
                ))}
              </ul>
            </Disclosure>
            <div className="-mt-1 px-5 pb-2.5">
              <FacePile names={people.othersOnline.slice(0, 5).map((p) => p.name)} more={people.othersOnline.length - 2} />
            </div>
          </section>

          <Disclosure label="Ignored" count={people.ignored.length} small className="self-start">
            <IgnoredList people={people.ignored} />
          </Disclosure>
        </div>
      </div>
    </Layout>
  );
}
