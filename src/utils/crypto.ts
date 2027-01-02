import { gcm } from '@noble/ciphers/aes.js';
import { pbkdf2 } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { randomBytes } from '@noble/hashes/utils.js';

const ITERATIONS = 120_000;

function toBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

export interface EncryptedBundle {
  s: string;
  i: string;
  d: string;
}

export function encryptPayload(plainJson: string, passcode: string): string {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const key = pbkdf2(sha256, passcode.trim(), salt, { c: ITERATIONS, dkLen: 32 });
  const ciphertext = gcm(key, iv).encrypt(new TextEncoder().encode(plainJson));
  const bundle: EncryptedBundle = {
    s: toBase64(salt),
    i: toBase64(iv),
    d: toBase64(ciphertext),
  };
  return JSON.stringify(bundle);
}

export function decryptPayload<T>(bundleJson: string, passcode: string): T {
  const bundle = JSON.parse(bundleJson) as EncryptedBundle;
  const salt = fromBase64(bundle.s);
  const iv = fromBase64(bundle.i);
  const ciphertext = fromBase64(bundle.d);
  const key = pbkdf2(sha256, passcode.trim(), salt, { c: ITERATIONS, dkLen: 32 });
  const plainBytes = gcm(key, iv).decrypt(ciphertext);
  return JSON.parse(new TextDecoder().decode(plainBytes)) as T;
}
