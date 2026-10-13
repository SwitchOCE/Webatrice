import { fireEvent, render, screen } from '@testing-library/react';

import { cardDataPreferencesStore } from '@app/hooks';
import type { CardDTO, TokenDTO } from '@app/services';
import Token from '../Token/Token';
import Card from './Card';

beforeEach(async () => {
  await cardDataPreferencesStore.whenReady();
  cardDataPreferencesStore.setValue({
    setPreferences: new Map(), setLongNames: new Map(),
    pictureUrlTemplates: ['https://mirror/!setcode!/!set:uuid!'],
    cardOverrides: { 'Lightning Bolt': 'missing-printing' },
  });
});

it.each(['card', 'token'])('renders a %s with a stale pin by name without selecting another printing', (kind) => {
  const record = { name: { value: 'Lightning Bolt' }, set: { value: 'LEA', uuid: 'other-printing' } };
  render(kind === 'card' ? <Card card={record as CardDTO} /> : <Token token={record as TokenDTO} />);
  const image = screen.getByRole('img', { name: 'Lightning Bolt' });
  expect(image).toHaveAttribute('src',
    'https://api.scryfall.com/cards/named?exact=Lightning%20Bolt&format=image&version=normal');
  fireEvent.error(image);
  expect(screen.getByRole('img', { name: 'Lightning Bolt' })).not.toHaveAttribute('src');
});
