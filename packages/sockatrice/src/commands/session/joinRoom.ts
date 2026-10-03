import { create } from '@bufbuild/protobuf';
import { WebClient } from '../../WebClient';

import {
  Command_JoinRoom_ext,
  Command_JoinRoomSchema,
  Command_LeaveRoom_ext,
  Command_LeaveRoomSchema,
  Response_JoinRoom_ext,
  Response_ResponseCode,
} from '../../generated';

/**
 * Joins a server room. Mirrors desktop `TabServer::joinRoom` / `joinRoomFinished`
 * (tab_server.cpp): a failed join is reported through `response.room.joinRoomFailed`
 * with the raw response code, but only for joins the user asked for. Auto-joins
 * (`userInitiated = false`, desktop's `setCurrent = false`) fail silently, as on desktop.
 */
export function joinRoom(roomId: number, userInitiated = true): void {
  sendJoinRoom(roomId, userInitiated, false);
}

function sendJoinRoom(roomId: number, userInitiated: boolean, isHealingRejoin: boolean): void {
  const fail = (responseCode: number) => {
    if (userInitiated) {
      WebClient.instance.response.room.joinRoomFailed(roomId, responseCode);
    }
  };

  WebClient.instance.protobuf.sendSessionCommand(Command_JoinRoom_ext, create(Command_JoinRoomSchema, { roomId }), {
    responseExt: Response_JoinRoom_ext,
    onSuccess: (response) => {
      if (response.roomInfo) {
        WebClient.instance.response.room.joinRoom(response.roomInfo);
      }
    },
    onResponseCode: {
      // The server already counts us as a room member although the client shows no room,
      // usually because two joins overlapped. Desktop heals this once by leaving and
      // rejoining; if the rejoin is rejected the same way, the error is surfaced.
      [Response_ResponseCode.RespContextError]: () => {
        if (isHealingRejoin) {
          fail(Response_ResponseCode.RespContextError);
          return;
        }
        // Not awaited: commands are processed in send order, so the server has dropped
        // the stale membership before the rejoin arrives. A failed leave only means the
        // membership was already gone, so it is not reported.
        WebClient.instance.protobuf.sendRoomCommand(roomId, Command_LeaveRoom_ext, create(Command_LeaveRoomSchema), {
          onError: () => {},
        });
        sendJoinRoom(roomId, userInitiated, true);
      },
    },
    onError: fail,
  });
}
