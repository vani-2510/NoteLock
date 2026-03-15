/**
 * crypto.ts
 *
 * Utility functions for implementing the Zero-Knowledge Architecture via the Web Crypto API.
 * This runs ENTIRELY on the client side.
 */

// We use a high iteration count for PBKDF2 to thwart brute force attacks.
const PBKDF2_ITERATIONS = 210000;
const SALT_SIZE = 16;
const IV_SIZE = 12; // 96 bits for AES-GCM

/**
 * Converts a string to an ArrayBuffer.
 */
function str2ab(str: string): ArrayBuffer {
  return new TextEncoder().encode(str).buffer;
}

/**
 * Converts an ArrayBuffer to a Base64 string.
 */
function ab2base64(buffer: ArrayBuffer): string {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Converts a Base64 string to an ArrayBuffer.
 */
function base642ab(b64: string): ArrayBuffer {
  const binary_string = atob(b64);
  const len = binary_string.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary_string.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Derives a CryptoKey from a Master Password and a Salt using PBKDF2.
 */
export async function deriveKey(password: string, saltBuffer: ArrayBuffer): Promise<CryptoKey> {
  const passwordKey = await window.crypto.subtle.importKey(
    "raw",
    str2ab(password),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: saltBuffer,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    passwordKey,
    { name: "AES-GCM", length: 256 },
    true, // Must be extractable to save in sessionStorage
    ["encrypt", "decrypt"]
  );
}

/**
 * Generates a random Salt for key derivation.
 */
export function generateSalt(): string {
  const salt = window.crypto.getRandomValues(new Uint8Array(SALT_SIZE));
  return ab2base64(salt.buffer);
}

/**
 * Generates an Authentication Hash from the Master Password.
 * This is what gets sent to the server to verify login, NOT the master password itself.
 * The server will then hash this against a stored bcrypt hash.
 */
export async function generateAuthKey(masterPassword: string, email: string): Promise<string> {
  // We use the email as a deterministic salt for the auth key so it's reproducible on login.
  const saltBuffer = str2ab(email.toLowerCase());

  const passwordKey = await window.crypto.subtle.importKey(
    "raw",
    str2ab(masterPassword),
    { name: "PBKDF2" },
    false,
    ["deriveBits"]
  );

  const authBits = await window.crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBuffer,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    passwordKey,
    256
  );

  return ab2base64(authBits);
}

/**
 * Encrypts a plaintext string using the provided AES-GCM CryptoKey.
 * Returns the Base64 encoded ciphertext and the Initialization Vector (IV).
 */
export async function encryptData(plaintext: string, key: CryptoKey): Promise<{ ciphertext: string; iv: string }> {
  const iv = window.crypto.getRandomValues(new Uint8Array(IV_SIZE));
  const encodedText = str2ab(plaintext);

  const encryptedBuffer = await window.crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv: iv,
    },
    key,
    encodedText
  );

  return {
    ciphertext: ab2base64(encryptedBuffer),
    iv: ab2base64(iv.buffer),
  };
}

/**
 * Decrypts a Base64 ciphertext back to plaintext using the provided AES-GCM CryptoKey and IV.
 */
export async function decryptData(ciphertextB64: string, ivB64: string, key: CryptoKey): Promise<string> {
  const ciphertextBuffer = base642ab(ciphertextB64);
  const ivBuffer = base642ab(ivB64);

  const decryptedBuffer = await window.crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: ivBuffer,
    },
    key,
    ciphertextBuffer
  );

  return new TextDecoder().decode(decryptedBuffer);
}
