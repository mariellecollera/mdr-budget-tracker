import { useRef, useState } from "react";
import { authErrorMessage } from "./errors";

/**
 * Runs one auth request at a time: `pending` while it is out, and `error` with
 * a message if it fails. Repeat clicks are ignored.
 */
export function useSubmit() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  async function submit(request: () => Promise<void>): Promise<boolean> {
    if (busy.current) return false;
    busy.current = true;
    setPending(true);
    setError(null);
    try {
      await request();
      return true;
    } catch (failure) {
      setError(authErrorMessage(failure));
      return false;
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return { pending, error, submit };
}
