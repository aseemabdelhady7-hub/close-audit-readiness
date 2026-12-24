export interface Entity {
  id: string;
  code: string;
  name: string;
}

export interface Workspace {
  schema: 1;
  id: string;
  kind: 'real' | 'demo';
  name: string;
  /** ISO 4217 code. A label only: the tool does not translate currencies. */
  currency: string;
  /** 1 to 12. */
  fiscalYearStart: number;
  entities: Entity[];
  createdAt: string;
  updatedAt: string;
}

export const CURRENCIES = ['SAR', 'AED', 'KWD', 'BHD', 'OMR', 'QAR', 'EGP', 'JOD', 'USD', 'EUR'];

export interface WorkspaceDetails {
  name: string;
  currency: string;
  fiscalYearStart: number;
  entities: Entity[];
}

export function createWorkspace(details: WorkspaceDetails, now = new Date()): Workspace {
  const stamp = now.toISOString();
  return {
    schema: 1,
    id: crypto.randomUUID(),
    kind: 'real',
    ...details,
    createdAt: stamp,
    updatedAt: stamp,
  };
}

export type DetailsProblem = 'name-missing' | 'entity-missing' | 'entity-incomplete' | 'entity-duplicate';

export function checkDetails(details: WorkspaceDetails): DetailsProblem | null {
  if (!details.name.trim()) return 'name-missing';
  if (details.entities.length === 0) return 'entity-missing';
  if (details.entities.some((e) => !e.code.trim() || !e.name.trim())) return 'entity-incomplete';
  const codes = details.entities.map((e) => e.code.trim().toLowerCase());
  return new Set(codes).size === codes.length ? null : 'entity-duplicate';
}

/** Guards data coming back from storage or a backup file. */
export function isWorkspace(value: unknown): value is Workspace {
  if (typeof value !== 'object' || value === null) return false;
  const w = value as Partial<Workspace>;
  return (
    w.schema === 1 &&
    typeof w.id === 'string' &&
    (w.kind === 'real' || w.kind === 'demo') &&
    typeof w.name === 'string' &&
    typeof w.currency === 'string' &&
    typeof w.fiscalYearStart === 'number' &&
    Array.isArray(w.entities) &&
    w.entities.every(
      (e) => typeof e?.id === 'string' && typeof e.code === 'string' && typeof e.name === 'string',
    )
  );
}
