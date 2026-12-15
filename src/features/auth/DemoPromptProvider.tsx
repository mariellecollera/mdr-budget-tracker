import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { DemoPromptContext } from "./DemoPromptContext";
import DemoPromptModal from "./DemoPromptModal";

/** Holds the demo dialog, so any page can open it. Mount inside the router. */
export function DemoPromptProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  /** What had focus before the dialog opened, to give it back on close. */
  const opener = useRef<HTMLElement | null>(null);

  const promptSignUp = useCallback(() => {
    opener.current = document.activeElement as HTMLElement | null;
    setIsOpen(true);
  }, []);
  const close = useCallback(() => {
    setIsOpen(false);
    opener.current?.focus?.();
  }, []);

  const value = useMemo(
    () => ({ promptSignUp, isOpen }),
    [promptSignUp, isOpen],
  );

  return (
    <DemoPromptContext.Provider value={value}>
      {children}
      {isOpen && <DemoPromptModal onClose={close} />}
    </DemoPromptContext.Provider>
  );
}
