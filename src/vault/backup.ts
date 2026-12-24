import { VaultError, type Bytes, type Sealed, type VaultHeader } from './crypto';

/**
 * Backup file layout. Everything except sizes, dates and record ids is ciphertext:
 *
 *   8 bytes   magic "FTCARBK1"
 *   4 bytes   header length, little endian
 *   n bytes   JSON header: wrapped key, and iv + length of each record
 *   ...       record ciphertexts, in header order
 *
 * One extra record, MANIFEST_ID, is sealed with the list of the others, so a file that lost a record
 * is refused instead of being restored incomplete.
 */
export const MANIFEST_ID = 'backup-manifest';
const MAGIC = 'FTCARBK1';
const MAX_HEADER = 32 * 1024 * 1024;

export interface StoredRecord extends Sealed {
  id: string;
}

export interface Backup {
  header: VaultHeader;
  records: StoredRecord[];
}

interface FileHeader {
  createdAt: string;
  iterations: number;
  salt: string;
  wrapIv: string;
  wrappedKey: string;
  records: { id: string; iv: string; size: number }[];
}

function toBase64(bytes: Bytes): string {
  return btoa(String.fromCharCode(...bytes));
}

function fromBase64(text: unknown, length: number): Bytes {
  if (typeof text !== 'string') throw new VaultError('bad-backup');
  const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  if (bytes.length !== length) throw new VaultError('bad-backup');
  return bytes;
}

export function writeBackup({ header, records }: Backup, createdAt: Date): Blob {
  const json: FileHeader = {
    createdAt: createdAt.toISOString(),
    iterations: header.iterations,
    salt: toBase64(header.salt),
    wrapIv: toBase64(header.wrapIv),
    wrappedKey: toBase64(header.wrappedKey),
    records: records.map((r) => ({ id: r.id, iv: toBase64(r.iv), size: r.data.length })),
  };
  const head = new TextEncoder().encode(JSON.stringify(json));
  const size = new Uint8Array(4);
  new DataView(size.buffer).setUint32(0, head.length, true);
  return new Blob([MAGIC, size, head, ...records.map((r) => r.data)], {
    type: 'application/octet-stream',
  });
}

export function readBackup(file: ArrayBuffer): Backup {
  try {
    const bytes = new Uint8Array(file);
    if (new TextDecoder().decode(bytes.subarray(0, 8)) !== MAGIC) throw new VaultError('bad-backup');
    const headLength = new DataView(file).getUint32(8, true);
    if (headLength > MAX_HEADER || 12 + headLength > bytes.length) throw new VaultError('bad-backup');
    const json = JSON.parse(
      new TextDecoder().decode(bytes.subarray(12, 12 + headLength)),
    ) as FileHeader;

    let offset = 12 + headLength;
    const seen = new Set<string>();
    const records = json.records.map(({ id, iv, size }): StoredRecord => {
      const valid =
        typeof id === 'string' && !seen.has(id) && Number.isInteger(size) && size >= 16;
      if (!valid || offset + size > bytes.length) throw new VaultError('bad-backup');
      seen.add(id);
      const data = bytes.slice(offset, offset + size);
      offset += size;
      return { id, iv: fromBase64(iv, 12), data };
    });
    if (offset !== bytes.length) throw new VaultError('bad-backup');

    return {
      header: {
        v: 1,
        iterations: json.iterations,
        salt: fromBase64(json.salt, 16),
        wrapIv: fromBase64(json.wrapIv, 12),
        wrappedKey: fromBase64(json.wrappedKey, 48),
      },
      records,
    };
  } catch {
    throw new VaultError('bad-backup');
  }
}

/** Checks the decrypted manifest against the records in the file. */
export function manifestMatches(manifest: unknown, ids: string[]): boolean {
  if (typeof manifest !== 'object' || manifest === null || !('ids' in manifest)) return false;
  const listed = manifest.ids;
  if (!Array.isArray(listed) || listed.length !== ids.length) return false;
  const present = new Set(ids);
  return listed.every((id) => present.has(id));
}
