import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

export type ConfirmOptions = {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
};

type PendingRequest = {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive: boolean;
  resolve: (value: boolean) => void;
};

type ConfirmFn = (options: string | ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

let globalConfirm: ConfirmFn | null = null;

/** Imperative helper for modules outside React hooks. Always resolves inside the mounted ConfirmDialogProvider. */
export function confirmAction(options: string | ConfirmOptions): Promise<boolean> {
  if (globalConfirm) return globalConfirm(options);
  return Promise.resolve(false);
}

export function ConfirmDialogProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<PendingRequest | null>(null);
  const queueRef = useRef<PendingRequest[]>([]);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const activeRef = useRef<PendingRequest | null>(null);

  const showNext = useCallback(() => {
    const next = queueRef.current.shift() ?? null;
    activeRef.current = next;
    setRequest(next);
  }, []);

  const confirm = useCallback<ConfirmFn>((input) => {
    const opts: ConfirmOptions = typeof input === "string" ? { message: input } : input;
    return new Promise<boolean>((resolve) => {
      const entry: PendingRequest = {
        title: opts.title ?? "Please confirm",
        message: opts.message,
        confirmLabel: opts.confirmLabel ?? "Continue",
        cancelLabel: opts.cancelLabel ?? "Cancel",
        destructive: Boolean(opts.destructive),
        resolve,
      };
      if (!activeRef.current) {
        activeRef.current = entry;
        setRequest(entry);
      } else {
        queueRef.current.push(entry);
      }
    });
  }, []);

  useEffect(() => {
    globalConfirm = confirm;
    return () => {
      if (globalConfirm === confirm) globalConfirm = null;
      if (activeRef.current) {
        activeRef.current.resolve(false);
        activeRef.current = null;
      }
      while (queueRef.current.length) {
        queueRef.current.shift()?.resolve(false);
      }
    };
  }, [confirm]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (request) {
      if (!dialog.open) dialog.showModal();
      requestAnimationFrame(() => cancelRef.current?.focus({ preventScroll: true }));
    } else if (dialog.open) {
      dialog.close();
    }
  }, [request]);

  const settle = useCallback((accepted: boolean) => {
    const current = activeRef.current;
    if (!current) return;
    activeRef.current = null;
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    current.resolve(accepted);
    showNext();
  }, [showNext]);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <dialog
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="gardenia-confirm-title"
        aria-describedby="gardenia-confirm-message"
        onCancel={(event) => {
          event.preventDefault();
          settle(false);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) settle(false);
        }}
        className="fixed inset-0 m-auto w-[min(calc(100vw-2rem),28rem)] border border-border bg-background p-0 font-body text-foreground backdrop:bg-primary/60"
      >
        {request && (
          <div className="p-ds-lg sm:p-ds-xl">
            <h2 id="gardenia-confirm-title" className="type-heading text-2xl">
              {request.title}
            </h2>
            <p id="gardenia-confirm-message" className="type-body mt-ds-md text-muted-foreground">
              {request.message}
            </p>
            <div className="mt-ds-xl flex flex-wrap justify-end gap-ds-sm border-t border-border pt-ds-lg">
              <button
                ref={cancelRef}
                type="button"
                onClick={() => settle(false)}
                className="ds-button ds-button-secondary min-h-12"
              >
                {request.cancelLabel}
              </button>
              <button
                type="button"
                onClick={() => settle(true)}
                className={
                  request.destructive
                    ? "ds-button min-h-12 border border-destructive bg-destructive text-destructive-foreground hover:opacity-90"
                    : "ds-button ds-button-primary min-h-12"
                }
              >
                {request.confirmLabel}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmFn {
  return useContext(ConfirmContext) ?? confirmAction;
}
