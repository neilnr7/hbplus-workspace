import { digest, getRandomValues } from 'expo-crypto';

// Give the PKCE client a secure random verifier and SHA-256 on Hermes.
if (!globalThis.crypto) globalThis.crypto = {};
if (!globalThis.crypto.getRandomValues)
  globalThis.crypto.getRandomValues = getRandomValues;
if (!globalThis.crypto.subtle) {
  globalThis.crypto.subtle = {
    digest: (algorithm, bytes) => digest(algorithm, bytes),
  };
}

