import { create } from '@bufbuild/protobuf';
import { WebClient } from '../../WebClient';

import { Command_AccountImage_ext, Command_AccountImageSchema } from '../../generated';

/** Replaces the logged-in user's avatar; an empty `image` removes it (desktop `DlgEditAvatar`). */
export function accountImage(
  image: Uint8Array,
  onChanged?: () => void,
  onFailure?: (responseCode: number) => void,
): void {
  WebClient.instance.protobuf.sendSessionCommand(Command_AccountImage_ext, create(Command_AccountImageSchema, { image }), {
    onSuccess: () => {
      WebClient.instance.response.session.accountImageChanged(image);
      onChanged?.();
    },
    onError: onFailure,
  });
}
