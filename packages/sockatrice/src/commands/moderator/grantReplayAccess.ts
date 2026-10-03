import { create } from '@bufbuild/protobuf';
import { WebClient } from '../../WebClient';

import { Command_GrantReplayAccess_ext, Command_GrantReplayAccessSchema } from '../../generated';

// RespContextError means the replay id does not exist (TabAdmin::grantReplayAccessProcessResponse).
export function grantReplayAccess(
  replayId: number,
  moderatorName: string,
  onGranted?: () => void,
  onFailure?: (responseCode: number) => void,
): void {
  WebClient.instance.protobuf.sendModeratorCommand(
    Command_GrantReplayAccess_ext,
    create(Command_GrantReplayAccessSchema, { replayId, moderatorName }),
    {
      onSuccess: () => {
        WebClient.instance.response.moderator.grantReplayAccess(replayId, moderatorName);
        onGranted?.();
      },
      onError: onFailure && ((responseCode) => onFailure(responseCode)),
    },
  );
}
