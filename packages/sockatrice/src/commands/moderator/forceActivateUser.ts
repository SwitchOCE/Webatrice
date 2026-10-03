import { create } from '@bufbuild/protobuf';
import { WebClient } from '../../WebClient';

import { Command_ForceActivateUser_ext, Command_ForceActivateUserSchema, Response_ResponseCode } from '../../generated';

// Servatrice answers through cmdActivateAccount, so a successful activation is
// RespActivationAccepted, never RespOk; RespActivationFailed means the account was
// already active and RespNameNotFound that it does not exist (TabAdmin::activateUserProcessResponse).
export function forceActivateUser(
  usernameToActivate: string,
  moderatorName: string,
  onActivated?: () => void,
  onFailure?: (responseCode: number) => void,
): void {
  const cmd = create(Command_ForceActivateUserSchema, { usernameToActivate, moderatorName });
  const activated = (): void => {
    WebClient.instance.response.moderator.forceActivateUser(usernameToActivate, moderatorName);
    onActivated?.();
  };
  WebClient.instance.protobuf.sendModeratorCommand(Command_ForceActivateUser_ext, cmd, {
    onSuccess: activated,
    onResponseCode: {
      [Response_ResponseCode.RespActivationAccepted]: activated,
    },
    onError: onFailure && ((responseCode) => onFailure(responseCode)),
  });
}
