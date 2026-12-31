import { dbQuery } from '../../../database/client';
import { mapDatabaseError } from '../shared/errors';

export interface SystemSettingRecord {
  key: string;
  group: string;
  value: unknown;
  isPublic: boolean;
}

export async function listPublicSettings(): Promise<SystemSettingRecord[]> {
  try {
    const res = await dbQuery<{
      setting_key: string;
      setting_group: string;
      setting_value: unknown;
      is_public: boolean;
    }>(
      `SELECT setting_key, setting_group, setting_value, is_public
       FROM public.system_settings
       WHERE is_public = TRUE
       ORDER BY setting_group ASC, setting_key ASC`,
    );
    return res.rows.map((r) => ({
      key: r.setting_key,
      group: r.setting_group,
      value: r.setting_value,
      isPublic: r.is_public,
    }));
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to load public settings.');
  }
}
