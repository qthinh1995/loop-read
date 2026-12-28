import { describe, expect, it } from "vitest";
import { decryptApiKey, encryptApiKey } from "@/lib/crypto/api-key";

const userA = "00000000-0000-0000-0000-00000000000a";
const userB = "00000000-0000-0000-0000-00000000000b";
const plaintext = "AIzaSyExampleKey1234567890";

describe("API key encryption", () => {
  it("round-trips a key", () => {
    const encrypted = encryptApiKey(plaintext, userA);
    expect(encrypted.nonce).toHaveLength(12);
    expect(encrypted.authTag).toHaveLength(16);
    expect(encrypted.keyVersion).toBe(1);
    expect(encrypted.ciphertext.toString("utf8")).not.toContain(plaintext);
    expect(decryptApiKey(encrypted, userA)).toBe(plaintext);
  });

  it("uses a unique nonce for every encryption", () => {
    const nonces = new Set<string>();
    for (let i = 0; i < 100; i++) nonces.add(encryptApiKey(plaintext, userA).nonce.toString("hex"));
    expect(nonces.size).toBe(100);
  });

  it("binds the ciphertext to the account", () => {
    const encrypted = encryptApiKey(plaintext, userA);
    expect(() => decryptApiKey(encrypted, userB)).toThrow();
  });

  it("rejects tampered ciphertext", () => {
    const encrypted = encryptApiKey(plaintext, userA);
    encrypted.ciphertext[0] = encrypted.ciphertext[0]! ^ 1;
    expect(() => decryptApiKey(encrypted, userA)).toThrow();
  });

  it("rejects unknown key versions", () => {
    const encrypted = { ...encryptApiKey(plaintext, userA), keyVersion: 2 };
    expect(() => decryptApiKey(encrypted, userA)).toThrow();
  });
});
