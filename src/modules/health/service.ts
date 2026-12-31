import { checkDatabaseHealth, type DatabaseHealthResult } from '../../../database/client';

export interface ServiceHealthPayload {
  service: 'toolnova-api';
  status: 'ok';
  phase: 'phase-2.1-database-foundation';
  uptimeSeconds: number;
}

export function getServiceHealth(): ServiceHealthPayload {
  return {
    service: 'toolnova-api',
    status: 'ok',
    phase: 'phase-2.1-database-foundation',
    uptimeSeconds: Math.floor(process.uptime()),
  };
}

export async function getDatabaseHealth(): Promise<DatabaseHealthResult> {
  return checkDatabaseHealth();
}
