"use client";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export type StoredIdentityKeyPair = {
  userId: number;
  publicKey: string;
  privateKey: string;
  fingerprint: string;
};

const DB_NAME = "securecomm-secure-store";
const STORE_NAME = "identity-keys";

function requireSubtle() {
  if (!globalThis.crypto?.subtle) {
    throw new Error("Web Crypto is not available in this browser.");
  }

  return globalThis.crypto.subtle;
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }

  if (value && typeof value === "object") {
    return Object.keys(value as Record<string, unknown>)
      .sort()
      .reduce<Record<string, unknown>>((accumulator, key) => {
        accumulator[key] = canonicalize((value as Record<string, unknown>)[key]);
        return accumulator;
      }, {});
  }

  return value;
}

function encodeAad(aad: Record<string, unknown>) {
  return encoder.encode(JSON.stringify(canonicalize(aad)));
}

function toBase64(buffer: ArrayBuffer | Uint8Array) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

function fromBase64(value: string) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

async function sha256(value: string) {
  const subtle = requireSubtle();
  const digest = await subtle.digest("SHA-256", encoder.encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function importPrivateKey(privateKey: string) {
  const subtle = requireSubtle();
  return subtle.importKey(
    "jwk",
    JSON.parse(privateKey) as JsonWebKey,
    {
      name: "ECDH",
      namedCurve: "P-256",
    },
    false,
    ["deriveKey"],
  );
}

async function importPublicKey(publicKey: string) {
  const subtle = requireSubtle();
  return subtle.importKey(
    "jwk",
    JSON.parse(publicKey) as JsonWebKey,
    {
      name: "ECDH",
      namedCurve: "P-256",
    },
    false,
    [],
  );
}

async function deriveConversationKey(privateKey: string, publicKey: string) {
  const subtle = requireSubtle();
  const importedPrivateKey = await importPrivateKey(privateKey);
  const importedPublicKey = await importPublicKey(publicKey);

  return subtle.deriveKey(
    {
      name: "ECDH",
      public: importedPublicKey,
    },
    importedPrivateKey,
    {
      name: "AES-GCM",
      length: 256,
    },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function generateIdentityKeyPair(userId: number) {
  const subtle = requireSubtle();
  const keyPair = await subtle.generateKey(
    {
      name: "ECDH",
      namedCurve: "P-256",
    },
    true,
    ["deriveKey"],
  );

  const publicJwk = await subtle.exportKey("jwk", keyPair.publicKey);
  const privateJwk = await subtle.exportKey("jwk", keyPair.privateKey);
  const publicKey = JSON.stringify(publicJwk);
  const privateKey = JSON.stringify(privateJwk);

  return {
    userId,
    publicKey,
    privateKey,
    fingerprint: await sha256(publicKey),
  } satisfies StoredIdentityKeyPair;
}

export async function fingerprintFromPublicKey(publicKey: string) {
  return sha256(publicKey);
}

export async function encryptForContact({
  plaintext,
  senderPrivateKey,
  receiverPublicKey,
  aad,
}: {
  plaintext: string;
  senderPrivateKey: string;
  receiverPublicKey: string;
  aad: Record<string, unknown>;
}) {
  const subtle = requireSubtle();
  const conversationKey = await deriveConversationKey(senderPrivateKey, receiverPublicKey);
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const additionalData = encodeAad(aad);
  const ciphertext = await subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
      additionalData,
    },
    conversationKey,
    encoder.encode(plaintext),
  );

  return {
    ciphertext: toBase64(ciphertext),
    nonce: toBase64(iv),
  };
}

export async function decryptForContact({
  ciphertext,
  nonce,
  receiverPrivateKey,
  senderPublicKey,
  aad,
}: {
  ciphertext: string;
  nonce: string;
  receiverPrivateKey: string;
  senderPublicKey: string;
  aad: Record<string, unknown>;
}) {
  const subtle = requireSubtle();
  const conversationKey = await deriveConversationKey(receiverPrivateKey, senderPublicKey);
  const decrypted = await subtle.decrypt(
    {
      name: "AES-GCM",
      iv: fromBase64(nonce),
      additionalData: encodeAad(aad),
    },
    conversationKey,
    fromBase64(ciphertext),
  );

  return decoder.decode(decrypted);
}

function openIdentityDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, 1);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: "userId" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Failed to open IndexedDB."));
  });
}

async function getFromIndexedDb<T>(key: number) {
  if (typeof window === "undefined") {
    return null;
  }

  if (!("indexedDB" in window)) {
    return null;
  }

  const database = await openIdentityDatabase();
  return new Promise<T | null>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).get(key);
    request.onsuccess = () => resolve((request.result as T | undefined) ?? null);
    request.onerror = () => reject(request.error ?? new Error("Failed to read IndexedDB."));
  });
}

async function setInIndexedDb<T extends { userId: number }>(value: T) {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return;
  }

  const database = await openIdentityDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const request = transaction.objectStore(STORE_NAME).put(value);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error("Failed to write IndexedDB."));
  });
}

export async function getStoredIdentityKeyPair(userId: number) {
  const indexedValue = await getFromIndexedDb<StoredIdentityKeyPair>(userId);
  if (indexedValue) {
    return indexedValue;
  }

  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(`securecomm.identity.${userId}`);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as StoredIdentityKeyPair;
    await setInIndexedDb(parsed);
    window.localStorage.removeItem(`securecomm.identity.${userId}`);
    return parsed;
  } catch {
    return null;
  }
}

export async function saveStoredIdentityKeyPair(identity: StoredIdentityKeyPair) {
  if (typeof window === "undefined") {
    return;
  }

  await setInIndexedDb(identity);
  window.localStorage.removeItem(`securecomm.identity.${identity.userId}`);
}
