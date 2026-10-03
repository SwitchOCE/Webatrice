import { create } from '@bufbuild/protobuf';
import { WebClient } from '../../WebClient';

import { Command_RemoveUserAvatar_ext, Command_RemoveUserAvatarSchema, Response_RemoveUserAvatar_ext } from '../../generated';

export function removeUserAvatar(
  userName: string,
  onRemoved?: (userName: string) => void,
  onFailure?: (responseCode: number) => void,
): void {
  WebClient.instance.protobuf.sendModeratorCommand(
    Command_RemoveUserAvatar_ext,
    create(Command_RemoveUserAvatarSchema, { userName }),
    {
      responseExt: Response_RemoveUserAvatar_ext,
      onSuccess: (response) => {
        // Servatrice echoes the canonical account name it acted on.
        const removedName = response.userName || userName;
        WebClient.instance.response.moderator.userAvatarRemoved?.(removedName);
        onRemoved?.(removedName);
      },
      onError: onFailure && ((responseCode) => onFailure(responseCode)),
    },
  );
}
