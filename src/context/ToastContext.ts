import { createContext, useContext } from "react";

/** A button in the toast, such as "Undo". */
export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  type?: string;
  duration?: number;
  action?: ToastAction;
}

export interface Toast {
  id: string;
  message: string;
  type: string;
  action?: ToastAction;
}

export interface ToastContextValue {
  showToast: (message: string, options?: ToastOptions) => string;
  dismissToast: (id: string) => void;
}

export const ToastContext = createContext<ToastContextValue | undefined>(
  undefined,
);

export function useToast() {
  const context = useContext(ToastContext);

  if (context === undefined) {
    throw new Error("useToast() must be used inside a <ToastProvider>");
  }

  return context;
}
