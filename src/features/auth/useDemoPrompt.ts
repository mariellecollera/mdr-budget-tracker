import { useContext } from "react";
import { DemoPromptContext } from "./DemoPromptContext";

/** Opens the "Log in or create an account" dialog for demo visitors. */
export function useDemoPrompt() {
  const context = useContext(DemoPromptContext);

  if (context === undefined) {
    throw new Error("useDemoPrompt() must be used inside a <DemoPromptProvider>");
  }

  return context;
}
