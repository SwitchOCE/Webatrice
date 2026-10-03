import { create } from '@bufbuild/protobuf';
import { WebClient } from '../../WebClient';

import { Command_GetUserAlts_ext, Command_GetUserAltsSchema, Response_UserAlts_ext } from '../../generated';

export function getUserAlts(userName: string, onFailure?: (responseCode: number) => void): void {
  WebClient.instance.protobuf.sendModeratorCommand(Command_GetUserAlts_ext, create(Command_GetUserAltsSchema, { userName }), {
    responseExt: Response_UserAlts_ext,
    onSuccess: (response) => {
      WebClient.instance.response.moderator.userAlts?.(userName, response.alts);
    },
    onError: onFailure && ((responseCode) => onFailure(responseCode)),
  });
}
