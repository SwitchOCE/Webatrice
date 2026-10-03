import { useTranslation } from 'react-i18next';

import Paper from '@mui/material/Paper';

import type { Response_ReportUserInfo } from '@cockatrice/sockatrice/generated';

import { formatEpoch } from './moderationFormat';

interface UserInfoPanelProps {
  userName: string;
  info: Response_ReportUserInfo | undefined;
  loading: boolean;
  failed: boolean;
}

/** Desktop TabModeration "User Info" group, filled from Command_ReportUserInfo. */
const UserInfoPanel = ({ userName, info, loading, failed }: UserInfoPanelProps) => {
  const { t } = useTranslation();
  const loadingText = loading ? t('Moderation.value.loading') : '';

  const status = (): string => {
    if (failed) {
      return t('Moderation.info.loadError');
    }
    if (!info) {
      return '';
    }
    const parts = [info.isActive ? t('Moderation.info.active') : t('Moderation.info.inactive')];
    if (info.isAdmin) {
      parts.push(t('Moderation.info.admin'));
    }
    return parts.join(', ');
  };

  const fields: [string, string][] = [
    [t('Moderation.info.name'), userName],
    [t('Moderation.info.registered'), info ? formatEpoch(info.registrationTime, t) : loadingText],
    [t('Moderation.info.lastLogin'), info ? formatEpoch(info.lastLogin, t) : loadingText],
    [t('Moderation.info.status'), status()],
    [t('Moderation.info.counts'), info
      ? t('Moderation.info.countsValue', { reports: info.totalReports, bans: info.totalBans, warnings: info.totalWarns })
      : ''],
  ];

  return (
    <Paper component="section" className="moderation__group" aria-label={t('Moderation.info.title')}>
      <h2 className="moderation__title">{t('Moderation.info.title')}</h2>
      <dl className="moderation__info">
        {fields.map(([label, value]) => (
          <div key={label} className="moderation__info-row">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
        <div className="moderation__info-row moderation__info-row--notes">
          <dt>{t('Moderation.info.adminNotes')}</dt>
          <dd className="moderation__notes">
            {info ? (info.adminNotes || t('Moderation.info.noNotes')) : ''}
          </dd>
        </div>
      </dl>
    </Paper>
  );
};

export default UserInfoPanel;
