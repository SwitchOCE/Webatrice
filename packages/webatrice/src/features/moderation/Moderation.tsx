import { useEffect, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';

import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';

import { AuthGuard, CapabilityGuard, ModGuard } from '@app/components';
import { AlertDialog, ConfirmDialog } from '@app/dialogs';
import { Layout } from '@app/feature-wrappers/layout';
import { ServerCapability } from '@cockatrice/datatrice';

import { formatEpoch, formatStaffLevel } from './moderationFormat';
import StaffTable from './StaffTable';
import TemporaryPasswordDialog from './TemporaryPasswordDialog';
import UserInfoPanel from './UserInfoPanel';
import { useModeration } from './useModeration';

import './Moderation.css';

const searchSchema = z.object({ userName: z.string() });
type SearchFormValues = z.infer<typeof searchSchema>;

/** Desktop TabModeration (tab_moderation.cpp). */
const Moderation = () => {
  const { t } = useTranslation();
  const moderation = useModeration();
  const { currentUser, investigation, pending } = moderation;

  const resolver = useMemo(() => zodResolver(searchSchema), []);
  const { control, handleSubmit, setValue } = useForm<SearchFormValues>({ defaultValues: { userName: '' }, resolver });

  // The search box shows whoever is being investigated, as desktop's investigate() fills it.
  useEffect(() => {
    if (currentUser) {
      setValue('userName', currentUser);
    }
  }, [currentUser, setValue]);

  const altsColumns = [
    t('Moderation.alts.user'), t('Moderation.alts.email'), t('Moderation.alts.clientId'), t('Moderation.alts.registered'),
    t('Moderation.alts.lastLogin'), t('Moderation.alts.warns'), t('Moderation.alts.bans'), t('Moderation.alts.active'),
  ];
  const altsRows = (investigation.alts ?? []).map((alt) => ({
    key: alt.userName,
    cells: [
      alt.userName, alt.email, alt.clientid, formatEpoch(alt.registrationTime, t), formatEpoch(alt.lastLogin, t),
      String(alt.warnCount), String(alt.banCount), alt.isActive ? t('Moderation.value.yes') : t('Moderation.value.no'),
    ],
  }));

  const sessionsColumns = [
    t('Moderation.sessions.ip'), t('Moderation.sessions.clientId'), t('Moderation.sessions.start'),
    t('Moderation.sessions.end'), t('Moderation.sessions.type'),
  ];
  const sessionsRows = (investigation.sessions ?? []).map((session, index) => ({
    key: `${session.startTime}-${index}`,
    cells: [
      session.ipAddress, session.clientid, formatEpoch(session.startTime, t),
      Number(session.endTime) === 0 ? t('Moderation.value.activeSession') : formatEpoch(session.endTime, t),
      session.connectionType,
    ],
  }));

  const staffColumns = [t('Moderation.staff.user'), t('Moderation.staff.level'), t('Moderation.staff.lastLogin')];
  const staffRows = (moderation.staffLogins ?? []).map((login) => ({
    key: login.userName,
    cells: [login.userName, formatStaffLevel(login.userLevel, t), formatEpoch(login.lastLogin, t)],
  }));

  const confirmText = moderation.confirm === 'resetPassword'
    ? { title: t('Moderation.confirm.resetTitle'), message: t('Moderation.confirm.reset', { userName: currentUser }) }
    : { title: t('Moderation.confirm.avatarTitle'), message: t('Moderation.confirm.avatar', { userName: currentUser }) };

  return (
    <Layout className="moderation scrollable">
      <AuthGuard />
      <ModGuard />
      <CapabilityGuard capability={ServerCapability.MODERATION_TOOLS} />

      <div className="moderation__top">
        <form
          className="moderation__search"
          role="search"
          onSubmit={handleSubmit(({ userName }) => moderation.investigate(userName))}
        >
          <Controller
            name="userName"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                size="small"
                type="search"
                placeholder={t('Moderation.search.placeholder')}
                slotProps={{ htmlInput: { 'aria-label': t('Moderation.search.placeholder') } }}
              />
            )}
          />
          <Button type="submit" variant="contained">{t('Moderation.search.investigate')}</Button>
        </form>
        <div className="moderation__actions">
          {moderation.canResetPassword && (
            <Button variant="outlined" disabled={!currentUser} onClick={() => moderation.requestConfirm('resetPassword')}>
              {t('Moderation.action.resetPassword')}
            </Button>
          )}
          <Button variant="outlined" disabled={!currentUser} onClick={() => moderation.requestConfirm('removeAvatar')}>
            {t('Moderation.action.removeAvatar')}
          </Button>
        </div>
      </div>

      <UserInfoPanel
        userName={currentUser}
        info={investigation.info}
        loading={pending.info}
        failed={moderation.failed.info}
      />

      <Paper component="section" className="moderation__group" aria-label={t('Moderation.alts.title')}>
        <h2 className="moderation__title">{t('Moderation.alts.title')}</h2>
        <StaffTable columns={altsColumns} rows={altsRows} loading={Boolean(currentUser) && pending.alts} />
      </Paper>

      <Paper component="section" className="moderation__group" aria-label={t('Moderation.sessions.title')}>
        <h2 className="moderation__title">{t('Moderation.sessions.title')}</h2>
        <StaffTable columns={sessionsColumns} rows={sessionsRows} loading={Boolean(currentUser) && pending.sessions} />
      </Paper>

      <Paper component="section" className="moderation__group" aria-label={t('Moderation.staff.title')}>
        <h2 className="moderation__title">{t('Moderation.staff.title')}</h2>
        <StaffTable columns={staffColumns} rows={staffRows} />
        <div className="moderation__refresh">
          <Button size="small" onClick={moderation.refreshStaffLogins}>{t('Moderation.staff.refresh')}</Button>
        </div>
      </Paper>

      <ConfirmDialog
        isOpen={moderation.confirm !== null}
        title={confirmText.title}
        message={confirmText.message}
        confirmLabel={t('Moderation.button.ok')}
        cancelLabel={t('Moderation.button.cancel')}
        destructive
        onConfirm={moderation.confirmAction}
        onCancel={moderation.cancelConfirm}
      />
      <TemporaryPasswordDialog result={moderation.temporaryPassword} onDismiss={moderation.dismissTemporaryPassword} />
      <AlertDialog
        isOpen={moderation.notice !== null}
        title={moderation.notice?.title ?? ''}
        message={moderation.notice?.message ?? ''}
        severity={moderation.notice?.severity ?? 'info'}
        buttonLabel={t('Moderation.button.ok')}
        onDismiss={moderation.dismissNotice}
      />
    </Layout>
  );
};

export default Moderation;
