// Staff tool round trips (desktop TabAdmin / TabModeration / TabDeveloper):
// each command is encoded, correlated by cmd_id, and its answer reaches both
// IWebClientResponse and the caller's outcome callbacks.

import { create } from '@bufbuild/protobuf';
import { describe, expect, it, vi } from 'vitest';

import * as Data from '../../src/generated';
import { AdminCommands, DeveloperCommands, ModeratorCommands } from '../../src';

import { connectAndLogin, getMockResponse } from '../../src/testing/setup';
import { buildResponse, buildResponseMessage, deliverMessage } from '../../src/testing/protobuf-builders';
import {
  findLastAdminCommand,
  findLastDeveloperCommand,
  findLastModeratorCommand,
} from '../../src/testing/command-capture';

const answer = (cmdId: bigint | number, responseCode: Data.Response_ResponseCode) =>
  deliverMessage(buildResponseMessage(buildResponse({ cmdId: Number(cmdId), responseCode })));

describe('administration round trips', () => {
  it('updateServerMessage, reloadConfig and shutdownServer acknowledge through the admin response', () => {
    connectAndLogin();

    AdminCommands.updateServerMessage();
    answer(findLastAdminCommand(Data.Command_UpdateServerMessage_ext).cmdId, Data.Response_ResponseCode.RespOk);
    AdminCommands.reloadConfig();
    answer(findLastAdminCommand(Data.Command_ReloadConfig_ext).cmdId, Data.Response_ResponseCode.RespOk);
    AdminCommands.shutdownServer('maintenance', 5);
    const shutdown = findLastAdminCommand(Data.Command_ShutdownServer_ext);
    expect(shutdown.value).toMatchObject({ reason: 'maintenance', minutes: 5 });
    answer(shutdown.cmdId, Data.Response_ResponseCode.RespOk);

    expect(getMockResponse().admin.updateServerMessage).toHaveBeenCalledTimes(1);
    expect(getMockResponse().admin.reloadConfig).toHaveBeenCalledTimes(1);
    expect(getMockResponse().admin.shutdownServer).toHaveBeenCalledTimes(1);
  });

  it('forceActivateUser treats RespActivationAccepted as the activation', () => {
    connectAndLogin();
    const onActivated = vi.fn();
    const onFailure = vi.fn();

    ModeratorCommands.forceActivateUser('newbie', 'admin', onActivated, onFailure);
    const { cmdId, value } = findLastModeratorCommand(Data.Command_ForceActivateUser_ext);
    expect(value).toMatchObject({ usernameToActivate: 'newbie', moderatorName: 'admin' });
    answer(cmdId, Data.Response_ResponseCode.RespActivationAccepted);

    expect(onActivated).toHaveBeenCalledTimes(1);
    expect(onFailure).not.toHaveBeenCalled();
    expect(getMockResponse().moderator.forceActivateUser).toHaveBeenCalledWith('newbie', 'admin');
  });

  it('forceActivateUser reports an already active account', () => {
    connectAndLogin();
    const onFailure = vi.fn();

    ModeratorCommands.forceActivateUser('veteran', 'admin', undefined, onFailure);
    answer(findLastModeratorCommand(Data.Command_ForceActivateUser_ext).cmdId, Data.Response_ResponseCode.RespActivationFailed);

    expect(onFailure).toHaveBeenCalledWith(Data.Response_ResponseCode.RespActivationFailed);
    expect(getMockResponse().moderator.forceActivateUser).not.toHaveBeenCalled();
  });

  it('grantReplayAccess reports an unknown replay id', () => {
    connectAndLogin();
    const onGranted = vi.fn();
    const onFailure = vi.fn();

    ModeratorCommands.grantReplayAccess(99, 'admin', onGranted, onFailure);
    answer(findLastModeratorCommand(Data.Command_GrantReplayAccess_ext).cmdId, Data.Response_ResponseCode.RespContextError);

    expect(onFailure).toHaveBeenCalledWith(Data.Response_ResponseCode.RespContextError);
    expect(onGranted).not.toHaveBeenCalled();
  });
});

describe('moderation round trips', () => {
  it('getUserAlts forwards the alts keyed by the investigated user', () => {
    connectAndLogin();

    ModeratorCommands.getUserAlts('alice');
    const { cmdId } = findLastModeratorCommand(Data.Command_GetUserAlts_ext);
    deliverMessage(buildResponseMessage(buildResponse({
      cmdId,
      responseCode: Data.Response_ResponseCode.RespOk,
      ext: Data.Response_UserAlts_ext,
      value: create(Data.Response_UserAltsSchema, {
        alts: [create(Data.ServerInfo_UserAltSchema, { userName: 'alice', clientid: 'c1' })],
      }),
    })));

    expect(getMockResponse().moderator.userAlts).toHaveBeenCalledWith('alice', [expect.objectContaining({ clientid: 'c1' })]);
  });

  it('reportUserInfo and getUserSessions report a failure code to the caller', () => {
    connectAndLogin();
    const infoFailed = vi.fn();
    const sessionsFailed = vi.fn();

    ModeratorCommands.reportUserInfo('ghost', infoFailed);
    answer(findLastModeratorCommand(Data.Command_ReportUserInfo_ext).cmdId, Data.Response_ResponseCode.RespNameNotFound);
    ModeratorCommands.getUserSessions('ghost', undefined, sessionsFailed);
    answer(findLastModeratorCommand(Data.Command_GetUserSessions_ext).cmdId, Data.Response_ResponseCode.RespInternalError);

    expect(infoFailed).toHaveBeenCalledWith(Data.Response_ResponseCode.RespNameNotFound);
    expect(sessionsFailed).toHaveBeenCalledWith(Data.Response_ResponseCode.RespInternalError);
    expect(getMockResponse().moderator.reportUserInfo).not.toHaveBeenCalled();
  });

  it('resetUserPassword hands the temporary password only to the caller', () => {
    connectAndLogin();
    const onReset = vi.fn();

    AdminCommands.resetUserPassword('alice', onReset);
    const { cmdId } = findLastAdminCommand(Data.Command_ResetUserPassword_ext);
    deliverMessage(buildResponseMessage(buildResponse({
      cmdId,
      responseCode: Data.Response_ResponseCode.RespOk,
      ext: Data.Response_ResetUserPassword_ext,
      value: create(Data.Response_ResetUserPasswordSchema, { userName: 'alice', temporaryPassword: 'tmp-123' }),
    })));

    expect(onReset).toHaveBeenCalledWith('alice', 'tmp-123');
  });

  it('removeUserAvatar reports the account the server acted on', () => {
    connectAndLogin();
    const onRemoved = vi.fn();

    ModeratorCommands.removeUserAvatar('ALICE', onRemoved);
    const { cmdId } = findLastModeratorCommand(Data.Command_RemoveUserAvatar_ext);
    deliverMessage(buildResponseMessage(buildResponse({
      cmdId,
      responseCode: Data.Response_ResponseCode.RespOk,
      ext: Data.Response_RemoveUserAvatar_ext,
      value: create(Data.Response_RemoveUserAvatarSchema, { userName: 'alice' }),
    })));

    expect(onRemoved).toHaveBeenCalledWith('alice');
    expect(getMockResponse().moderator.userAvatarRemoved).toHaveBeenCalledWith('alice');
  });

  it('getServerStats reports a failure so the Developer page leaves its pending state', () => {
    connectAndLogin();
    const onFailure = vi.fn();

    DeveloperCommands.getServerStats(onFailure);
    answer(findLastDeveloperCommand(Data.Command_GetServerStats_ext).cmdId, Data.Response_ResponseCode.RespFunctionNotAllowed);

    expect(onFailure).toHaveBeenCalledWith(Data.Response_ResponseCode.RespFunctionNotAllowed);
  });
});
