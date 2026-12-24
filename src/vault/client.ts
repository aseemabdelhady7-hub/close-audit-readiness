import { VaultError, type Sealed, type VaultErrorCode, type VaultHeader } from './crypto';
import type { VaultRequest, VaultResponse } from './worker';
// Inlined on purpose: a blob: worker inherits this page's Content-Security-Policy, so it is also
// bound by connect-src 'none'. A worker loaded from its own URL would not be.
import VaultWorker from './worker?worker&inline';

interface Pending {
  resolve(value: unknown): void;
  reject(error: VaultError): void;
}

export class VaultClient {
  private readonly worker = new VaultWorker();
  private readonly pending = new Map<number, Pending>();
  private seq = 0;
  private closed = false;

  constructor() {
    this.worker.onmessage = (event: MessageEvent<VaultResponse>) => {
      const { seq, result, error } = event.data;
      const waiting = this.pending.get(seq);
      this.pending.delete(seq);
      if (error) waiting?.reject(new VaultError(error as VaultErrorCode));
      else waiting?.resolve(result);
    };
    this.worker.onerror = () => this.close('storage');
  }

  private call<T>(request: VaultRequest): Promise<T> {
    if (this.closed) return Promise.reject(new VaultError('locked'));
    const seq = ++this.seq;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(seq, { resolve: resolve as (value: unknown) => void, reject });
      this.worker.postMessage({ seq, request });
    });
  }

  create(password: string) {
    return this.call<VaultHeader>({ op: 'create', password });
  }
  unlock(header: VaultHeader, password: string) {
    return this.call<null>({ op: 'unlock', header, password });
  }
  change(header: VaultHeader, current: string, next: string) {
    return this.call<VaultHeader>({ op: 'change', header, current, next });
  }
  seal(id: string, value: unknown) {
    return this.call<Sealed>({ op: 'seal', id, value });
  }
  open(id: string, sealed: Sealed) {
    return this.call<unknown>({ op: 'open', id, sealed });
  }

  /** Drops the key. Nothing can be read or written until the password is entered again. */
  close(reason: VaultErrorCode = 'locked') {
    this.closed = true;
    this.worker.terminate();
    for (const waiting of this.pending.values()) waiting.reject(new VaultError(reason));
    this.pending.clear();
  }
}
