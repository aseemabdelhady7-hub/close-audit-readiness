/**
 * Vault cryptography. Pure functions over Web Crypto, no storage and no DOM.
 *
 * password --PBKDF2-SHA-256--> wrapping key --AES-GCM--> data key --AES-GCM--> records
 *
 * The data key is random. Changing the password only re-wraps it, so records do not have to be
 * rewritten. Each record is bound to its id, so ciphertexts cannot be swapped between records.
 */

export type Bytes = Uint8Array<ArrayBuffer>;

export const KDF_ITERATIONS = 600_000;
/** Bounds for a header that comes from a file: too low is unsafe, too high would hang the browser. */
const MIN_ITERATIONS = 600_000;
const MAX_ITERATIONS = 5_000_000;
export const MIN_PASSWORD_LENGTH = 10;

export interface VaultHeader {
  v: 1;
  iterations: number;
  salt: Bytes;
  wrapIv: Bytes;
  wrappedKey: Bytes;
}

export interface Sealed {
  iv: Bytes;
  data: Bytes;
}

export type VaultErrorCode =
  | 'wrong-password'
  | 'weak-password'
  | 'corrupt'
  | 'bad-backup'
  | 'conflict'
  | 'locked'
  | 'storage';

export class VaultError extends Error {
  readonly code: VaultErrorCode;
  constructor(code: VaultErrorCode) {
    super(code);
    this.name = 'VaultError';
    this.code = code;
  }
}

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });
const WRAP_CONTEXT = encoder.encode('ftcar/v1/data-key');

function randomBytes(length: number): Bytes {
  return crypto.getRandomValues(new Uint8Array(length));
}

function recordContext(id: string): Bytes {
  return encoder.encode(`ftcar/v1/record/${id}`);
}

async function wrappingKey(password: string, salt: Bytes, iterations: number): Promise<CryptoKey> {
  // NFKC so the same Arabic or accented password works from any keyboard or operating system.
  const material = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password.normalize('NFKC')),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['wrapKey', 'unwrapKey'],
  );
}

async function wrap(dataKey: CryptoKey, password: string): Promise<VaultHeader> {
  if ([...password].length < MIN_PASSWORD_LENGTH) throw new VaultError('weak-password');
  const salt = randomBytes(16);
  const wrapIv = randomBytes(12);
  const kek = await wrappingKey(password, salt, KDF_ITERATIONS);
  const wrapped = await crypto.subtle.wrapKey('raw', dataKey, kek, {
    name: 'AES-GCM',
    iv: wrapIv,
    additionalData: WRAP_CONTEXT,
  });
  return { v: 1, iterations: KDF_ITERATIONS, salt, wrapIv, wrappedKey: new Uint8Array(wrapped) };
}

async function unwrap(header: VaultHeader, password: string, extractable: boolean): Promise<CryptoKey> {
  if (
    header.v !== 1 ||
    !Number.isInteger(header.iterations) ||
    header.iterations < MIN_ITERATIONS ||
    header.iterations > MAX_ITERATIONS
  ) {
    throw new VaultError('corrupt');
  }
  const kek = await wrappingKey(password, header.salt, header.iterations);
  try {
    return await crypto.subtle.unwrapKey(
      'raw',
      header.wrappedKey,
      kek,
      { name: 'AES-GCM', iv: header.wrapIv, additionalData: WRAP_CONTEXT },
      { name: 'AES-GCM', length: 256 },
      extractable,
      ['encrypt', 'decrypt'],
    );
  } catch {
    throw new VaultError('wrong-password');
  }
}

export async function createVault(password: string): Promise<{ header: VaultHeader; key: CryptoKey }> {
  const extractable = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, [
    'encrypt',
    'decrypt',
  ]);
  const header = await wrap(extractable, password);
  // The key that stays in memory for the session cannot be exported.
  return { header, key: await unwrap(header, password, false) };
}

export function openVault(header: VaultHeader, password: string): Promise<CryptoKey> {
  return unwrap(header, password, false);
}

export async function changePassword(
  header: VaultHeader,
  current: string,
  next: string,
): Promise<VaultHeader> {
  return wrap(await unwrap(header, current, true), next);
}

export async function seal(key: CryptoKey, id: string, value: unknown): Promise<Sealed> {
  const iv = randomBytes(12);
  const data = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: recordContext(id) },
    key,
    encoder.encode(JSON.stringify(value)),
  );
  return { iv, data: new Uint8Array(data) };
}

export async function open(key: CryptoKey, id: string, sealed: Sealed): Promise<unknown> {
  try {
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: sealed.iv, additionalData: recordContext(id) },
      key,
      sealed.data,
    );
    return JSON.parse(decoder.decode(plain));
  } catch {
    throw new VaultError('corrupt');
  }
}
