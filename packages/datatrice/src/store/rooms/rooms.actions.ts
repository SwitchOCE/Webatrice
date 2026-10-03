import { createAction } from '@reduxjs/toolkit';

import { Enriched } from '../../types';
import { roomsSlice } from './rooms.reducer';

const SignalActions = {
  gameCreated: createAction<{ roomId: number }>('rooms/gameCreated'),
  // Inbound Event_RoomSay; the rooms listener filters it before addMessage stores it.
  roomSayReceived: createAction<{ roomId: number; message: Enriched.Message }>('rooms/roomSayReceived'),
};

export const Actions = { ...roomsSlice.actions, ...SignalActions };

export type RoomsAction = ReturnType<typeof Actions[keyof typeof Actions]>;
