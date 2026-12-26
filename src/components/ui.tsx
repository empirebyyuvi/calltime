import {
  useEffect,
  useRef,
  type ButtonHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";
import {
  Check,
  ChevronDown,
  CircleAlert,
  Info,
  Minus,
  X,
} from "lucide-react";
import { cn } from "../utils/cn";

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */

type ButtonVariant = "primary" | "flame" | "outline" | "ghost" | "soft" | "danger" | "acid";
type ButtonSize = "sm" | "md" | "lg" | "icon";

const BUTTON_BASE =
  "inline-flex shrink-0 items-center justify-center whitespace-nowrap font-semibold leading-none transition-[transform,background-color,color,border-color,box-shadow] duration-150 active:translate-y-px disabled:pointer-events-none disabled:opacity-40";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-ink text-cream shadow-[2px_2px_0_0_#ff5a2a] hover:bg-ink-soft",
  flame: "bg-flame text-white shadow-[2px_2px_0_0_#16160f] hover:bg-[#f04c1e]",
  outline: "border border-ink/15 bg-cream text-ink hover:border-ink/40 hover:bg-white",
  ghost: "text-ink/65 hover:bg-ink/[0.06] hover:text-ink",
  soft: "bg-ink/[0.06] text-ink hover:bg-ink/[0.11]",
  danger: "bg-red-600 text-white shadow-[2px_2px_0_0_#16160f] hover:bg-red-700",
  acid: "bg-acid text-ink shadow-[2px_2px_0_0_#16160f] hover:bg-[#c8e559]",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "h-8 gap-1.5 rounded-[7px] px-2.5 text-xs [&_svg]:h-3.5 [&_svg]:w-3.5",
  md: "h-10 gap-2 rounded-[9px] px-3.5 text-sm [&_svg]:h-4 [&_svg]:w-4",
  lg: "h-11 gap-2 rounded-[10px] px-5 text-sm [&_svg]:h-4 [&_svg]:w-4",
  icon: "h-9 w-9 rounded-[9px] p-0 [&_svg]:h-4 [&_svg]:w-4",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  variant = "primary",
  size = "md",
  type = "button",
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(BUTTON_BASE, BUTTON_VARIANTS[variant], BUTTON_SIZES[size], className)}
      {...rest}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Form fields                                                         */
/* ------------------------------------------------------------------ */

export const labelCls =
  "mb-1.5 flex items-center justify-between gap-2 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-ink/55";

export const fieldBase =
  "w-full rounded-lg border border-ink/15 bg-white text-ink outline-none transition placeholder:text-ink/35 focus:border-ink/45 focus:ring-2 focus:ring-flame/25 disabled:opacity-50";

export const inputCls = cn(fieldBase, "h-10 px-3 text-sm");

export const textareaCls = cn(fieldBase, "min-h-[76px] resize-y px-3 py-2.5 text-sm leading-relaxed");

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  wrapperClassName?: string;
}

/** Native select with a consistent chevron and styling. */
export function Select({ wrapperClassName, className, children, ...rest }: SelectProps) {
  return (
    <div className={cn("relative min-w-0", wrapperClassName)}>
      <select
        className={cn(
          fieldBase,
          "h-10 w-full appearance-none truncate py-0 pl-3 pr-8 text-sm",
          className,
        )}
        {...rest}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink/40"
        aria-hidden="true"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Overlays                                                            */
/* ------------------------------------------------------------------ */

let bodyLockCount = 0;
let savedBodyOverflow = "";

/** Shared scroll lock so nested dialogs behave. */
export function useBodyLock(): void {
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (bodyLockCount === 0) {
      savedBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    bodyLockCount += 1;
    return () => {
      bodyLockCount = Math.max(0, bodyLockCount - 1);
      if (bodyLockCount === 0) document.body.style.overflow = savedBodyOverflow;
    };
  }, []);
}

function usePanelFocus(): React.RefObject<HTMLDivElement | null> {
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
  }, []);
  return panelRef;
}

const MODAL_SIZES = {
  sm: "max-w-md",
  md: "max-w-xl",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
} as const;

export interface ModalProps {
  title: string;
  eyebrow?: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: keyof typeof MODAL_SIZES;
  zClass?: string;
}

export function Modal({
  title,
  eyebrow,
  description,
  onClose,
  children,
  footer,
  size = "md",
  zClass = "z-50",
}: ModalProps) {
  useBodyLock();
  const panelRef = usePanelFocus();

  return (
    <div className={cn("fixed inset-0 flex items-end justify-center sm:items-center sm:p-6", zClass)}>
      <div
        className="anim-fade absolute inset-0 bg-ink/55 backdrop-blur-[2px]"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={cn(
          "anim-rise relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-ink/15 bg-cream shadow-[8px_8px_0_0_rgba(22,22,15,0.22)] outline-none sm:rounded-2xl",
          MODAL_SIZES[size],
        )}
      >
        <header className="flex items-start justify-between gap-4 border-b border-ink/10 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            {eyebrow ? (
              <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-flame">{eyebrow}</p>
            ) : null}
            <h2 className="mt-1 font-display text-[24px] font-semibold leading-[1.05] tracking-[-0.02em] text-ink sm:text-[28px]">
              {title}
            </h2>
            {description ? (
              <p className="mt-2 max-w-[52ch] text-[13px] leading-relaxed text-ink/55">{description}</p>
            ) : null}
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="-mr-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink/45 transition hover:bg-ink/[0.06] hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="nice-scroll min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>

        {footer ? (
          <footer className="border-t border-ink/10 bg-paper/45 px-5 py-4 sm:px-6">{footer}</footer>
        ) : null}
      </div>
    </div>
  );
}

export interface DrawerProps {
  title: string;
  eyebrow?: string;
  onClose: () => void;
  children: ReactNode;
}

export function Drawer({ title, eyebrow, onClose, children }: DrawerProps) {
  useBodyLock();
  const panelRef = usePanelFocus();

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="anim-fade absolute inset-0 bg-ink/55 backdrop-blur-[2px]"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="anim-slide-right relative flex h-[100dvh] w-full max-w-[580px] flex-col overflow-hidden border-l border-ink/15 bg-cream shadow-[-8px_0_0_0_rgba(22,22,15,0.16)] outline-none"
      >
        <header className="flex items-start justify-between gap-4 border-b border-ink/10 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            {eyebrow ? (
              <p className="truncate font-mono text-[9.5px] uppercase tracking-[0.2em] text-flame">
                {eyebrow}
              </p>
            ) : null}
            <h2 className="mt-1 font-display text-[26px] font-semibold leading-[1.02] tracking-[-0.025em] text-ink">
              {title}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close scene editor"
            onClick={onClose}
            className="-mr-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink/45 transition hover:bg-ink/[0.06] hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="nice-scroll min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Confirm + toast                                                     */
/* ------------------------------------------------------------------ */

export interface ConfirmDialogProps {
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "default";
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Keep it",
  tone = "danger",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal
      title={title}
      onClose={onCancel}
      size="sm"
      zClass="z-[70]"
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="outline" size="md" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant={tone === "danger" ? "danger" : "primary"} size="md" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
            tone === "danger" ? "bg-red-100 text-red-700" : "bg-ink/[0.06] text-ink/60",
          )}
        >
          <CircleAlert className="h-4 w-4" />
        </span>
        <div className="text-[13.5px] leading-relaxed text-ink/70">{message}</div>
      </div>
    </Modal>
  );
}

export type ToastTone = "ok" | "error" | "info";

export interface ToastBannerProps {
  message: string;
  tone?: ToastTone;
  onClose: () => void;
}

export function ToastBanner({ message, tone = "ok", onClose }: ToastBannerProps) {
  return (
    <div className="no-print pointer-events-none fixed inset-x-0 bottom-5 z-[90] flex justify-center px-4">
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "anim-toast pointer-events-auto flex max-w-[min(92vw,560px)] items-start gap-2.5 rounded-xl border px-4 py-3 text-[13px] font-medium leading-snug shadow-[5px_5px_0_0_rgba(22,22,15,0.2)]",
          tone === "error"
            ? "border-ink/20 bg-flame text-white"
            : tone === "info"
              ? "border-ink/15 bg-cream text-ink"
              : "border-cream/10 bg-ink text-cream",
        )}
      >
        <span className="mt-0.5 shrink-0">
          {tone === "error" ? (
            <CircleAlert className="h-4 w-4" />
          ) : tone === "info" ? (
            <Info className="h-4 w-4 text-flame" />
          ) : (
            <Check className="h-4 w-4 text-acid" strokeWidth={2.6} />
          )}
        </span>
        <span className="min-w-0 flex-1">{message}</span>
        <button
          type="button"
          aria-label="Dismiss notification"
          onClick={onClose}
          className="-mr-1 -mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md opacity-60 transition hover:bg-white/10 hover:opacity-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

/** Thin progress bar used in headers and dialogs. */
export function MiniBar({
  value,
  tone = "ink",
  className,
}: {
  value: number;
  tone?: "ink" | "flame" | "acid";
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-ink/10", className)}>
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-500",
          tone === "flame" ? "bg-flame" : tone === "acid" ? "bg-acid" : "bg-ink",
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/** Small status dot + label used in mode hints. */
export function ModeChip({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "flame" | "acid" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.14em]",
        tone === "flame"
          ? "border-flame/30 bg-flame/10 text-flame"
          : tone === "acid"
            ? "border-ink/15 bg-acid text-ink"
            : "border-ink/10 bg-white/60 text-ink/50",
      )}
    >
      {children}
    </span>
  );
}

export { Minus };
