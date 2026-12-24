/// <reference lib="webworker" />
import {
  changePassword,
  createVault,
  open,
  openVault,
  seal,
  VaultError,
  type Sealed,
  type VaultHeader,
} from './crypto';

/**
 * Holds the data key for one unlocked session. The key never leaves this worker, so locking is
 * simply terminating it.
 */
export type VaultRequest =
  | { op: 'create'; password: string }
  | { op: 'unlock'; header: VaultHeader; password: string }
  | { op: 'change'; header: VaultHeader; current: string; next: string }
  | { op: 'seal'; id: string; value: unknown }
  | { op: 'open'; id: string; sealed: Sealed };

export interface VaultResponse {
  seq: number;
  result?: unknown;
  error?: string;
}

const scope = self as unknown as DedicatedWorkerGlobalScope;
let key: CryptoKey | null = null;

async function run(request: VaultRequest): Promise<unknown> {
  switch (request.op) {
    case 'create': {
      const vault = await createVault(request.password);
      key = vault.key;
      return vault.header;
    }
    case 'unlock':
      key = await openVault(request.header, request.password);
      return null;
    case 'change':
      return changePassword(request.header, request.current, request.next);
    case 'seal':
      if (!key) throw new VaultError('locked');
      return seal(key, request.id, request.value);
    case 'open':
      if (!key) throw new VaultError('locked');
      return open(key, request.id, request.sealed);
  }
}

scope.onmessage = async (event: MessageEvent<{ seq: number; request: VaultRequest }>) => {
  const { seq, request } = event.data;
  let response: VaultResponse;
  try {
    response = { seq, result: await run(request) };
  } catch (error) {
    response = { seq, error: error instanceof VaultError ? error.code : 'storage' };
  }
  scope.postMessage(response);
};
