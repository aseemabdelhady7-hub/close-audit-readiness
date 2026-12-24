import { beforeAll, describe, expect, it } from 'vitest';
import { MANIFEST_ID, manifestMatches, readBackup, writeBackup } from '../../src/vault/backup';
import {
  changePassword,
  createVault,
  KDF_ITERATIONS,
  open,
  openVault,
  seal,
  type VaultHeader,
} from '../../src/vault/crypto';

const PASSWORD = 'ميزان مراجعة 2026';
const SECRET = { name: 'شركة سرية', amount: 1234567 };
let header: VaultHeader;
let key: CryptoKey;

beforeAll(async () => {
  ({ header, key } = await createVault(PASSWORD));
});

describe('vault', () => {
  it('opens with the right password and returns the same data', async () => {
    const sealed = await seal(key, 'a', SECRET);
    expect(await open(await openVault(header, PASSWORD), 'a', sealed)).toEqual(SECRET);
  });

  it('refuses a wrong password', async () => {
    await expect(openVault(header, `${PASSWORD}.`)).rejects.toMatchObject({ code: 'wrong-password' });
  });

  it('refuses a short password', async () => {
    await expect(createVault('123456789')).rejects.toMatchObject({ code: 'weak-password' });
  });

  it('accepts the same password typed in another Unicode form', async () => {
    const vault = await createVault('caf\u00e9 budget');
    await expect(openVault(vault.header, 'cafe\u0301 budget')).resolves.toBeDefined();
  });

  it('keeps the session key out of reach of scripts', async () => {
    expect(key.extractable).toBe(false);
    await expect(crypto.subtle.exportKey('raw', key)).rejects.toThrow();
  });

  it('never repeats ciphertext or salt', async () => {
    const [one, two] = [await seal(key, 'a', SECRET), await seal(key, 'a', SECRET)];
    expect(one.data).not.toEqual(two.data);
    expect(one.iv).not.toEqual(two.iv);
    expect((await createVault(PASSWORD)).header.salt).not.toEqual(header.salt);
  });

  it('detects a changed byte', async () => {
    const sealed = await seal(key, 'a', SECRET);
    sealed.data[3]! ^= 1;
    await expect(open(key, 'a', sealed)).rejects.toMatchObject({ code: 'corrupt' });
  });

  it('detects a record moved to another id', async () => {
    const sealed = await seal(key, 'a', SECRET);
    await expect(open(key, 'b', sealed)).rejects.toMatchObject({ code: 'corrupt' });
  });

  it('changes the password without rewriting records', async () => {
    const sealed = await seal(key, 'a', SECRET);
    const next = await changePassword(header, PASSWORD, 'another long one');
    expect(await open(await openVault(next, 'another long one'), 'a', sealed)).toEqual(SECRET);
    await expect(openVault(next, PASSWORD)).rejects.toMatchObject({ code: 'wrong-password' });
    await expect(changePassword(header, 'not the password', 'another long one')).rejects.toMatchObject({
      code: 'wrong-password',
    });
  });

  it.each([1000, 1e12, 600_000.5])('refuses a header asking for %s iterations', async (iterations) => {
    expect(KDF_ITERATIONS).toBeGreaterThanOrEqual(600_000);
    await expect(openVault({ ...header, iterations }, PASSWORD)).rejects.toMatchObject({ code: 'corrupt' });
  });
});

describe('backup file', () => {
  const build = async () => {
    const records = [
      { id: 'a', ...(await seal(key, 'a', SECRET)) },
      { id: MANIFEST_ID, ...(await seal(key, MANIFEST_ID, { ids: ['a'] })) },
    ];
    return new Uint8Array(await writeBackup({ header, records }, new Date(0)).arrayBuffer());
  };

  it('restores exactly what was written', async () => {
    const backup = readBackup((await build()).buffer);
    const restored = await openVault(backup.header, PASSWORD);
    expect(await open(restored, 'a', backup.records[0]!)).toEqual(SECRET);
    expect(manifestMatches(await open(restored, MANIFEST_ID, backup.records[1]!), ['a'])).toBe(true);
  });

  it('contains no readable user data', async () => {
    const text = new TextDecoder().decode(await build());
    expect(text).not.toContain(SECRET.name);
    expect(text).not.toContain(String(SECRET.amount));
  });

  it('refuses truncated, extended and foreign files', async () => {
    const file = await build();
    const longer = new Uint8Array(file.length + 1);
    longer.set(file);
    for (const bad of [
      file.slice(0, 5),
      file.slice(0, 40),
      file.slice(0, -1),
      longer,
      new Uint8Array(0),
      new TextEncoder().encode('PK this is some other kind of file'),
    ]) {
      expect(() => readBackup(bad.buffer)).toThrow('bad-backup');
    }
  });

  it('notices a missing, extra or renamed record', () => {
    expect(manifestMatches({ ids: ['a', 'b'] }, ['a'])).toBe(false);
    expect(manifestMatches({ ids: ['a'] }, ['a', 'b'])).toBe(false);
    expect(manifestMatches({ ids: ['a'] }, ['b'])).toBe(false);
    expect(manifestMatches(null, [])).toBe(false);
  });
});
