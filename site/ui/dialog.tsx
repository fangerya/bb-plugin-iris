// Dialog (shadcn, on Base UI), drawn in the site's identity: the look lives in site/styles/ui.css.
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { useEffect } from "react";
import { cn } from "@/site/lib/utils";

function Dialog(props: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogClose(props: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

function DialogContent({ className, overlayClassName, children, ...props }: DialogPrimitive.Popup.Props & { overlayClassName?: string }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop data-slot="dialog-overlay" className={cn("ui-overlay", overlayClassName)} />
      <DialogPrimitive.Popup data-slot="dialog-content" className={cn("ui-dialog", className)} {...props}>
        {children}
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  );
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return <DialogPrimitive.Title data-slot="dialog-title" className={cn("ui-dialog-title", className)} {...props} />;
}

function DialogDescription({ className, ...props }: DialogPrimitive.Description.Props) {
  return <DialogPrimitive.Description data-slot="dialog-description" className={cn("ui-dialog-description", className)} {...props} />;
}

/**
 * Closes a sheet that only exists up to a width when the window grows past it (a phone turned on its side,
 * a window dragged wider). The button that opened it is gone by then, and left open it would keep the page
 * from scrolling. `upTo` is the last width, in px, at which the sheet's button shows.
 */
function useCloseAbove(open: boolean, upTo: number, close: () => void) {
  useEffect(() => {
    if (!open || typeof matchMedia === "undefined") return;
    const wider = matchMedia(`(min-width: ${upTo + 1}px)`);
    const check = () => {
      if (wider.matches) close();
    };
    wider.addEventListener("change", check);
    return () => wider.removeEventListener("change", check);
  }, [open, upTo, close]);
}

export { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, useCloseAbove };
