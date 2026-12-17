import { createContext } from "react";

export interface DemoPromptValue {
  /** Asks a demo visitor to log in or create an account to save anything. */
  promptSignUp: () => void;
  isOpen: boolean;
}

export const DemoPromptContext = createContext<DemoPromptValue | undefined>(
  undefined,
);
