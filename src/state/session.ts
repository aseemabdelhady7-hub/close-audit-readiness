import { createWorkspace, isWorkspace, type Workspace, type WorkspaceDetails } from '../model/workspace';
import { MANIFEST_ID, manifestMatches, readBackup, writeBackup, type StoredRecord } from '../vault/backup';
import { VaultClient } from '../vault/client';
import { VaultError, type VaultErrorCode, type VaultHeader } from '../vault/crypto';
import { deleteDatabase, readVault, writeVault } from '../vault/db';
import { prefs } from './prefs';
import { Store } from './store';

export interface SessionState {
  /** loading: checking storage. locked: a vault exists and needs its password. open: ready to work. */
  status: 'loading' | 'locked' | 'open';
  /** False while the work lives in memory only. */
  hasVault: boolean;
  workspaces: Workspace[];
  save: 'idle' | 'saving' | 'failed';
  saveError: VaultErrorCode | null;
  /** Why the app is on the lock screen, when the user did not ask for it. */
  lockReason: 'idle' | 'other-tab' | null;
}

const EMPTY: SessionState = {
  status: 'open',
  hasVault: false,
  workspaces: [],
  save: 'idle',
  saveError: null,
  lockReason: null,
};

const recordId = (workspace: Workspace) => `workspace/${workspace.id}`;
const codeOf = (error: unknown): VaultErrorCode =>
  error instanceof VaultError ? error.code : 'storage';

class SessionStore extends Store<SessionState> {
  private client: VaultClient | null = null;
  private header: VaultHeader | null = null;
  private rev: number | null = null;
  private queue: Promise<void> = Promise.resolve();
  private lastActivity = Date.now();
  private readonly channel =
    typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('ftcar');

  constructor() {
    super({ ...EMPTY, status: 'loading' });
    if (this.channel) {
      this.channel.onmessage = (event: MessageEvent<string>) => {
        if (event.data === 'wiped') this.reset();
        // Another tab saved. This one would only fail with a conflict, so reopen from storage.
        else if (this.state.hasVault && this.state.status === 'open') this.forceLock('other-tab');
        else if (this.state.workspaces.length === 0) void this.start();
      };
    }
  }

  async start() {
    try {
      const vault = await readVault();
      this.set(vault ? { ...EMPTY, status: 'locked', hasVault: true } : EMPTY);
    } catch {
      // Storage is unavailable (some private windows). The tool still works, in memory.
      this.set(EMPTY);
    }
  }

  // --- workspaces -----------------------------------------------------------------------------

  addWorkspace(details: WorkspaceDetails): Workspace {
    const workspace = createWorkspace(details);
    this.set({ workspaces: [...this.state.workspaces, workspace] });
    this.persist([workspace]);
    return workspace;
  }

  updateWorkspace(id: string, details: WorkspaceDetails) {
    const current = this.state.workspaces.find((w) => w.id === id);
    if (!current) return;
    const next: Workspace = { ...current, ...details, updatedAt: new Date().toISOString() };
    this.set({ workspaces: this.state.workspaces.map((w) => (w.id === id ? next : w)) });
    this.persist([next]);
  }

  removeWorkspace(id: string) {
    const target = this.state.workspaces.find((w) => w.id === id);
    if (!target) return;
    this.set({ workspaces: this.state.workspaces.filter((w) => w.id !== id) });
    this.persist([], [recordId(target)]);
  }

  // --- saving ---------------------------------------------------------------------------------

  private persist(changed: Workspace[], remove: string[] = []) {
    // After a failure storage is behind the screen, and only retrySave (which writes all) catches up.
    if (!this.state.hasVault || this.state.save === 'failed') return;
    this.set({ save: 'saving' });
    this.queue = this.queue.then(async () => {
      const { client, header } = this;
      if (!client || !header || this.state.save === 'failed') return;
      try {
        const put = await this.sealAll(client, changed);
        this.rev = await writeVault({ expectedRev: this.rev, header, put, remove });
        this.channel?.postMessage('changed');
        this.set({ save: 'idle' });
      } catch (error) {
        this.saveFailed(client, error);
      }
    });
  }

  private saveFailed(client: VaultClient, error: unknown) {
    if (client !== this.client) return; // Locked or replaced meanwhile.
    // A newer save from another tab wins; reopen from it instead of overwriting it.
    if (codeOf(error) === 'conflict') this.forceLock('other-tab');
    else this.set({ save: 'failed', saveError: codeOf(error) });
  }

  /** Writes everything on screen again after a failed save. */
  async retrySave() {
    await this.queue;
    const { client, header } = this;
    if (!client || !header) return;
    this.set({ save: 'saving', saveError: null });
    try {
      const put = await this.sealAll(client, this.state.workspaces);
      this.rev = await writeVault({ expectedRev: this.rev, header, put, replaceAll: true });
      this.channel?.postMessage('changed');
      this.set({ save: 'idle' });
    } catch (error) {
      this.saveFailed(client, error);
    }
  }

  private sealAll(client: VaultClient, workspaces: Workspace[]): Promise<StoredRecord[]> {
    return Promise.all(
      workspaces.map(async (w) => ({ id: recordId(w), ...(await client.seal(recordId(w), w)) })),
    );
  }

  /** First save: creates the vault and moves the in-memory work into it. */
  async createVault(password: string) {
    const client = new VaultClient();
    try {
      const header = await client.create(password);
      const saved = this.state.workspaces;
      const put = await this.sealAll(client, saved);
      this.rev = await writeVault({ expectedRev: null, header, put });
      this.adopt(client, header);
      this.set({ hasVault: true, save: 'idle', saveError: null });
      this.channel?.postMessage('changed');
      // Asks the browser not to evict the data under storage pressure. It may decline.
      void navigator.storage?.persist?.().catch(() => false);
    } catch (error) {
      client.close();
      throw error;
    }
  }

  private adopt(client: VaultClient, header: VaultHeader) {
    this.client?.close();
    this.client = client;
    this.header = header;
    this.touch();
  }

  // --- lock and unlock ------------------------------------------------------------------------

  async unlock(password: string) {
    const vault = await readVault();
    if (!vault) return this.start();
    const client = new VaultClient();
    try {
      await client.unlock(vault.header, password);
      const workspaces = await this.openAll(client, vault.records);
      this.rev = vault.rev;
      this.adopt(client, vault.header);
      this.set({ ...EMPTY, hasVault: true, workspaces });
    } catch (error) {
      client.close();
      throw error;
    }
  }

  private async openAll(client: VaultClient, records: StoredRecord[]): Promise<Workspace[]> {
    const values = await Promise.all(records.map((r) => client.open(r.id, r)));
    if (!values.every(isWorkspace)) throw new VaultError('corrupt');
    return values.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  /** Waits for pending saves. Refuses while a save has failed, so locking never loses work. */
  async lock(reason: SessionState['lockReason'] = null) {
    if (!this.state.hasVault || this.state.status !== 'open') return;
    await this.queue;
    if (this.state.save === 'failed') return;
    this.forceLock(reason);
  }

  private forceLock(reason: SessionState['lockReason']) {
    this.client?.close();
    this.client = null;
    this.header = null;
    this.rev = null;
    this.set({ ...EMPTY, status: 'locked', hasVault: true, lockReason: reason });
  }

  touch = () => {
    this.lastActivity = Date.now();
  };

  /** Compares clock times rather than counting ticks, so it also holds after the laptop sleeps. */
  checkIdle = () => {
    const limit = prefs.get().autoLockMinutes * 60_000;
    if (Date.now() - this.lastActivity >= limit) void this.lock('idle');
  };

  async changePassword(current: string, next: string) {
    await this.queue;
    const { client, header } = this;
    if (!client || !header) throw new VaultError('locked');
    const updated = await client.change(header, current, next);
    this.rev = await writeVault({ expectedRev: this.rev, header: updated });
    this.header = updated;
    this.channel?.postMessage('changed');
  }

  // --- backup and wipe ------------------------------------------------------------------------

  async exportBackup(): Promise<Blob> {
    await this.queue;
    const { client } = this;
    const vault = await readVault();
    if (!client || !vault) throw new VaultError('locked');
    const manifest = await client.seal(MANIFEST_ID, { ids: vault.records.map((r) => r.id) });
    return writeBackup(
      { header: vault.header, records: [...vault.records, { id: MANIFEST_ID, ...manifest }] },
      new Date(),
    );
  }

  /** Checks and decrypts the whole file before touching what is stored now. */
  async importBackup(file: ArrayBuffer, password: string) {
    const backup = readBackup(file);
    const records = backup.records.filter((r) => r.id !== MANIFEST_ID);
    const sealedManifest = backup.records.find((r) => r.id === MANIFEST_ID);
    if (!sealedManifest) throw new VaultError('bad-backup');

    const client = new VaultClient();
    try {
      await client.unlock(backup.header, password);
      const manifest = await client.open(MANIFEST_ID, sealedManifest);
      if (!manifestMatches(manifest, records.map((r) => r.id))) throw new VaultError('bad-backup');
      const workspaces = await this.openAll(client, records);

      await this.queue;
      const existing = await readVault();
      this.rev = await writeVault({
        expectedRev: existing?.rev ?? null,
        header: backup.header,
        put: records,
        replaceAll: true,
      });
      this.adopt(client, backup.header);
      this.set({ ...EMPTY, hasVault: true, workspaces });
      this.channel?.postMessage('changed');
    } catch (error) {
      client.close();
      throw error;
    }
  }

  async wipe() {
    await this.queue;
    this.channel?.postMessage('wiped');
    this.reset();
    await deleteDatabase();
    prefs.reset();
  }

  private reset() {
    this.client?.close();
    this.client = null;
    this.header = null;
    this.rev = null;
    this.set(EMPTY);
  }
}

export const session = new SessionStore();
