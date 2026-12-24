import type { StoredRecord } from './backup';
import { VaultError, type VaultHeader } from './crypto';

/** IndexedDB holds ciphertext only: the wrapped key and the sealed records. */
export const DB_NAME = 'ftcar';
const META = 'meta';
const RECORDS = 'records';
const VAULT = 'vault';

interface VaultRow {
  header: VaultHeader;
  /** Grows with every write, so a tab with stale data cannot overwrite a newer save. */
  rev: number;
}

export interface VaultSnapshot extends VaultRow {
  records: StoredRecord[];
}

let connection: Promise<IDBDatabase> | null = null;

function connect(): Promise<IDBDatabase> {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(META);
      request.result.createObjectStore(RECORDS, { keyPath: 'id' });
    };
    request.onsuccess = () => {
      const db = request.result;
      const release = () => {
        connection = null;
      };
      db.onclose = release;
      db.onversionchange = () => {
        db.close();
        release();
      };
      resolve(db);
    };
    request.onerror = () => reject(new VaultError('storage'));
  }).catch((error: unknown) => {
    connection = null;
    throw error instanceof VaultError ? error : new VaultError('storage');
  });
  return connection;
}

async function transact<T>(
  mode: IDBTransactionMode,
  body: (tx: IDBTransaction, done: (value: T) => void, fail: (error: VaultError) => void) => void,
): Promise<T> {
  const db = await connect();
  return new Promise<T>((resolve, reject) => {
    let value: T;
    let failure = new VaultError('storage');
    try {
      const tx = db.transaction([META, RECORDS], mode);
      tx.oncomplete = () => resolve(value);
      tx.onabort = () => reject(failure);
      body(
        tx,
        (v) => {
          value = v;
        },
        (error) => {
          failure = error;
          tx.abort();
        },
      );
    } catch {
      reject(failure);
    }
  });
}

export function readVault(): Promise<VaultSnapshot | null> {
  return transact('readonly', (tx, done) => {
    const meta = tx.objectStore(META).get(VAULT);
    const records = tx.objectStore(RECORDS).getAll();
    records.onsuccess = () => {
      const row = meta.result as VaultRow | undefined;
      done(row ? { ...row, records: records.result as StoredRecord[] } : null);
    };
  });
}

export interface VaultWrite {
  /** The revision this change is based on; null when no vault is expected to exist. */
  expectedRev: number | null;
  header: VaultHeader;
  put?: StoredRecord[];
  remove?: string[];
  /** Drop every existing record first (restoring a backup). */
  replaceAll?: boolean;
}

/** Applies the whole change or none of it, and returns the new revision. */
export function writeVault(write: VaultWrite): Promise<number> {
  return transact('readwrite', (tx, done, fail) => {
    const meta = tx.objectStore(META);
    const current = meta.get(VAULT);
    current.onsuccess = () => {
      const row = current.result as VaultRow | undefined;
      if ((row?.rev ?? null) !== write.expectedRev) return fail(new VaultError('conflict'));
      const rev = (row?.rev ?? 0) + 1;
      const records = tx.objectStore(RECORDS);
      if (write.replaceAll) records.clear();
      for (const id of write.remove ?? []) records.delete(id);
      for (const record of write.put ?? []) records.put(record);
      meta.put({ header: write.header, rev } satisfies VaultRow, VAULT);
      done(rev);
    };
  });
}

export async function deleteDatabase(): Promise<void> {
  if (connection) (await connection.catch(() => null))?.close();
  connection = null;
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DB_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(new VaultError('storage'));
    // Other tabs close their connection on "versionchange"; the deletion then goes ahead.
  });
}
