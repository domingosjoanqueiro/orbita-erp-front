'use client';

/*
 * Pautas à espera da administração (entregues por validar / validadas por publicar).
 * Atualiza ao mudar de página e a cada 2 minutos.
 */

import { useEffect, useState } from 'react';
import { ApiService } from '@/shared/services/api/api.service';
import { extractApiData } from '@/shared/utils/api.utils';

export interface PendingSubmissions {
  submitted: number;
  validated: number;
}

class PendingService extends ApiService {
  constructor() {
    super('company');
  }
  async count(): Promise<PendingSubmissions> {
    return extractApiData<PendingSubmissions>(await this.get<unknown>('/assessment-scores/submissions/pending-count'));
  }
}

const pendingService = new PendingService();

export function usePendingSubmissions(enabled: boolean, refreshKey?: string): PendingSubmissions | null {
  const [pending, setPending] = useState<PendingSubmissions | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const load = () =>
      pendingService
        .count()
        .then((data) => !cancelled && setPending(data))
        .catch(() => !cancelled && setPending(null));
    load();
    const timer = setInterval(load, 120_000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [enabled, refreshKey]);

  return enabled ? pending : null;
}
