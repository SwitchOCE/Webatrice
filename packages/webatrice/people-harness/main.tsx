import '../src/polyfills';

import { Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { StyledEngineProvider } from '@mui/material/styles';

import { DatatriceProvider, WebClientProvider } from '@cockatrice/datatrice/react';
import { extensions } from '@app/store';
import { AppThemeProvider } from '@app/components';
import { CLIENT_CONFIG, CLIENT_OPTIONS } from '../src/clientConfig';
import AppShell from '../src/AppShell';
import { connected31State } from '../src/__test-utils__/storeFixtures';
import { buildPeopleState } from './fixture';

import '../src/i18n';
import '../src/index.css';

const q = new URLSearchParams(window.location.search);
const variant = (q.get('data') ?? 'full') as 'full' | 'empty' | 'none-online';
window.localStorage.setItem('webatrice.lastRoute', '/people');

const seeded = buildPeopleState(variant);
const base = connected31State as Record<string, any>;
const state = {
  ...base,
  server: { ...base.server, ...seeded.server, info: { ...base.server.info, name: 'Rooster Ranges' } },
  rooms: { ...base.rooms, ...seeded.rooms },
  games: { ...base.games, ...seeded.games },
};
(window as unknown as { __protoUnread: Record<string, number> }).__protoUnread = seeded.unread;

const keepSession = () => (next: (a: unknown) => unknown) => (a: { type?: string }) =>
  (a.type === 'server/initialized' ? a : next(a));

createRoot(document.getElementById('root')!).render(
  <DatatriceProvider extensions={extensions} preloadedState={state as never} additionalMiddleware={[keepSession as never]}>
    <WebClientProvider config={CLIENT_CONFIG} options={CLIENT_OPTIONS}>
      <StyledEngineProvider injectFirst>
        <AppThemeProvider>
          <Suspense fallback="loading">
            <AppShell />
          </Suspense>
        </AppThemeProvider>
      </StyledEngineProvider>
    </WebClientProvider>
  </DatatriceProvider>,
);
