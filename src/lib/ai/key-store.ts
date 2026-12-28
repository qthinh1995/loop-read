import "server-only";
import { decryptApiKey, encryptApiKey, type EncryptedApiKey } from "@/lib/crypto/api-key";
import { adminRpc } from "@/lib/supabase/admin";

export type ApiKeyStatus = "active" | "invalid" | "quota_exceeded";

export type ApiKeyView = { configured: false } | { configured: true; status: ApiKeyStatus };

export type StoredApiKey = {
  keyId: string;
  status: ApiKeyStatus;
  /** Decrypts the key in memory for an outbound call. */
  reveal: () => string;
};

type ApiKeyRow = {
  key_id: string;
  ciphertext: string;
  nonce: string;
  auth_tag: string;
  key_version: number;
  status: ApiKeyStatus;
};

const toBytea = (value: Buffer) => `\\x${value.toString("hex")}`;
const fromBytea = (value: string) => Buffer.from(value.replace(/^\\x/, ""), "hex");

async function readRow(userId: string): Promise<ApiKeyRow | undefined> {
  const [row] = await adminRpc<ApiKeyRow[]>("get_api_key", { p_user_id: userId });
  return row;
}

export async function getStoredApiKey(userId: string): Promise<StoredApiKey | null> {
  const row = await readRow(userId);
  if (!row) return null;
  const encrypted: EncryptedApiKey = {
    ciphertext: fromBytea(row.ciphertext),
    nonce: fromBytea(row.nonce),
    authTag: fromBytea(row.auth_tag),
    keyVersion: row.key_version,
  };
  return {
    keyId: row.key_id,
    status: row.status,
    reveal: () => decryptApiKey(encrypted, userId),
  };
}

export async function getApiKeyView(userId: string): Promise<ApiKeyView> {
  const row = await readRow(userId);
  return row ? { configured: true, status: row.status } : { configured: false };
}

export async function putApiKey(userId: string, plaintext: string, status: ApiKeyStatus): Promise<string> {
  const encrypted = encryptApiKey(plaintext, userId);
  return adminRpc<string>("put_api_key", {
    p_user_id: userId,
    p_ciphertext: toBytea(encrypted.ciphertext),
    p_nonce: toBytea(encrypted.nonce),
    p_auth_tag: toBytea(encrypted.authTag),
    p_key_version: encrypted.keyVersion,
    p_status: status,
  });
}

export async function setApiKeyStatus(userId: string, keyId: string, status: ApiKeyStatus): Promise<boolean> {
  return adminRpc<boolean>("set_api_key_status", { p_user_id: userId, p_key_id: keyId, p_status: status });
}

export async function deleteApiKey(userId: string): Promise<void> {
  await adminRpc<void>("delete_api_key", { p_user_id: userId });
}
