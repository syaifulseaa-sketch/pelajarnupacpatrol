import {
  DEFAULT_AGENDAS,
  DEFAULT_BLOCKS,
  DEFAULT_LEADERS,
  DEFAULT_PUBLICATIONS,
  DEFAULT_REPOSITORIES,
  DEFAULT_SETTINGS,
  DEFAULT_TICKER,
} from '../../server/seed.ts';
import type { WacanaBundle } from '../types/wacana.ts';
import { createDefaultMotivationSettings } from './motivation-engine.ts';
import { attachPublicationReadCounts } from './wacana-utils.ts';

export function createDefaultPublicBundle(): WacanaBundle {
  const published = DEFAULT_PUBLICATIONS
    .filter((p) => p.status === 'PUBLISHED')
    .sort((a, b) => a.order - b.order);

  return {
    settings: { ...DEFAULT_SETTINGS },
    blocks: { ...DEFAULT_BLOCKS },
    publications: attachPublicationReadCounts(published, {}),
    agendas: [...DEFAULT_AGENDAS].sort((a, b) => a.order - b.order),
    leaders: DEFAULT_LEADERS.filter((l) => !l.archived).sort((a, b) => a.order - b.order),
    ticker: DEFAULT_TICKER.filter((t) => t.active).sort(
      (a, b) => b.priority - a.priority || a.order - b.order
    ),
    repositories: [...DEFAULT_REPOSITORIES],
    motivationSettings: createDefaultMotivationSettings(),
  };
}
