import { type CSSProperties, type ReactNode } from "react";
import { Dialog, Heading, Modal as AriaModal, ModalOverlay } from "react-aria-components";
import { cx } from "@/utils/cx";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  maxWidth?: number | string;
}

export function Modal({ open, onClose, title, children, footer, maxWidth }: ModalProps) {
  const style: CSSProperties = {
    maxWidth: maxWidth != null ? (typeof maxWidth === "number" ? `${maxWidth}px` : maxWidth) : 520,
  };

  return (
    <ModalOverlay
      isOpen={open}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      isDismissable
      className={({ isEntering, isExiting }) =>
        cx(
          "fixed inset-0 z-100 flex min-h-full items-end justify-center bg-[color-mix(in_oklab,#3d3139_42%,transparent)] backdrop-blur-[3px] sm:items-center sm:p-5",
          isEntering && "duration-200 ease-out animate-in fade-in",
          isExiting && "duration-150 ease-in animate-out fade-out",
        )
      }
    >
      <AriaModal
        style={style}
        className={({ isEntering, isExiting }) =>
          cx(
            "max-h-[92vh] w-full overflow-y-auto rounded-t-[22px] bg-primary p-6 shadow-lg ring-1 ring-secondary_alt max-sm:!max-w-full sm:max-h-[calc(100vh-40px)] sm:rounded-[22px] sm:p-7",
            isEntering &&
              "duration-200 ease-out animate-in slide-in-from-bottom-6 sm:slide-in-from-bottom-0 sm:zoom-in-95",
            isExiting && "duration-150 ease-in animate-out slide-out-to-bottom-6 sm:zoom-out-95",
          )
        }
      >
        <Dialog className="outline-hidden">
          {title && (
            <Heading slot="title" className="mb-1 font-display text-2xl text-primary italic">
              {title}
            </Heading>
          )}
          {children}
          {footer && (
            <div className="mt-5 flex justify-end gap-2.5 border-t border-secondary pt-4">
              {footer}
            </div>
          )}
        </Dialog>
      </AriaModal>
    </ModalOverlay>
  );
}
