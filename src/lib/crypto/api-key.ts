import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { getEnv } from "@/lib/env";

const ALGORITHM = "aes-256-gcm";
const NONCE_BYTES = 12;
const TAG_BYTES = 16;
const CURRENT_VERSION = 1;

export type EncryptedApiKey = {
  ciphertext: Buffer;
  nonce: Buffer;
  authTag: Buffer;
  keyVersion: number;
};

function encryptionKey(version: number): Buffer {
  if (version !== CURRENT_VERSION) throw new Error("Unsupported API key encryption version");
  return Buffer.from(getEnv().API_KEY_ENCRYPTION_KEY, "base64");
}

export function encryptApiKey(plaintext: string, userId: string): EncryptedApiKey {
  const nonce = randomBytes(NONCE_BYTES);
  const cipher = createCipheriv(ALGORITHM, encryptionKey(CURRENT_VERSION), nonce, {
    authTagLength: TAG_BYTES,
  });
  cipher.setAAD(Buffer.from(userId, "utf8"));
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return { ciphertext, nonce, authTag: cipher.getAuthTag(), keyVersion: CURRENT_VERSION };
}

export function decryptApiKey(encrypted: EncryptedApiKey, userId: string): string {
  if (encrypted.nonce.length !== NONCE_BYTES || encrypted.authTag.length !== TAG_BYTES) {
    throw new Error("Malformed encrypted API key");
  }
  const decipher = createDecipheriv(ALGORITHM, encryptionKey(encrypted.keyVersion), encrypted.nonce, {
    authTagLength: TAG_BYTES,
  });
  decipher.setAAD(Buffer.from(userId, "utf8"));
  decipher.setAuthTag(encrypted.authTag);
  return Buffer.concat([decipher.update(encrypted.ciphertext), decipher.final()]).toString("utf8");
}
