import { useCallback, useState } from "react";
import type { Bill } from "../../types";
import { useDemoPrompt } from "../auth/useDemoPrompt";
import { useSession } from "../auth/useSession";

/** Which bill is being paid, for `PayBillDialog`. */
export function usePayDialog() {
  const { isDemo } = useSession();
  const { promptSignUp } = useDemoPrompt();
  const [paying, setPaying] = useState<Bill | null>(null);

  const requestPay = useCallback(
    (bill: Bill) => {
      // The demo can't save, so say so now instead of after the confirm.
      if (isDemo) promptSignUp();
      else setPaying(bill);
    },
    [isDemo, promptSignUp],
  );
  const close = useCallback(() => setPaying(null), []);

  return { paying, requestPay, close };
}
