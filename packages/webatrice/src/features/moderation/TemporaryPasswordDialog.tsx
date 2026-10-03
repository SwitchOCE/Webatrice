import { useTranslation } from 'react-i18next';

import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';

import type { TemporaryPassword } from './useModeration';

interface TemporaryPasswordDialogProps {
  result: TemporaryPassword | null;
  onDismiss: () => void;
}

/**
 * Desktop TabModeration::resetPasswordResponse. The temporary password is shown
 * once; dismissing the dialog drops the only copy the client holds.
 */
const TemporaryPasswordDialog = ({ result, onDismiss }: TemporaryPasswordDialogProps) => {
  const { t } = useTranslation();

  return (
    <Dialog open={result !== null} onClose={onDismiss} aria-labelledby="temporary-password-title">
      <DialogTitle id="temporary-password-title">{t('Moderation.password.title')}</DialogTitle>
      <DialogContent>
        <DialogContentText>{t('Moderation.password.for', { userName: result?.userName ?? '' })}</DialogContentText>
        <code className="moderation__password" aria-label={t('Moderation.password.label')}>
          {result?.temporaryPassword}
        </code>
        <DialogContentText>{t('Moderation.password.secureChannel')}</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button variant="contained" onClick={onDismiss} autoFocus>{t('Moderation.button.ok')}</Button>
      </DialogActions>
    </Dialog>
  );
};

export default TemporaryPasswordDialog;
