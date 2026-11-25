import { useCallback, useRef } from "react";

/**
 * One idempotency key per distinct submit. Tapping "Send" twice, or retrying after a failed
 * request, reuses the key, so the server creates the order only once. A changed cart gets a new key.
 */
export function useSubmitKey() {
  const ref = useRef<{ signature: string; key: string } | null>(null);

  const keyFor = useCallback((signature: string) => {
    if (!ref.current || ref.current.signature !== signature) {
      ref.current = { signature, key: crypto.randomUUID() };
    }
    return ref.current.key;
  }, []);

  const reset = useCallback(() => {
    ref.current = null;
  }, []);

  return { keyFor, reset };
}
