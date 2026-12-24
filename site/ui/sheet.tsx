"use client"

import * as React from "react"
import { Dialog as SheetPrimitive } from "@base-ui/react/dialog"
import { cn } from "@/site/lib/utils"

import { Button } from "@/site/ui/button"
import { XIcon } from "lucide-react"

function Sheet({ ...props }: SheetPrimitive.Root.Props) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({ ...props }: SheetPrimitive.Trigger.Props) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({ ...props }: SheetPrimitive.Close.Props) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({ ...props }: SheetPrimitive.Portal.Props) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function SheetOverlay({ className, ...props }: SheetPrimitive.Backdrop.Props) {
  return (
    <SheetPrimitive.Backdrop
      data-slot="sheet-overlay"
      className={cn(
        "s:fixed s:inset-0 s:z-50 s:bg-black/10 s:transition-opacity s:duration-150 s:data-ending-style:opacity-0 s:data-starting-style:opacity-0 s:supports-backdrop-filter:backdrop-blur-xs",
        className
      )}
      {...props}
    />
  )
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  ...props
}: SheetPrimitive.Popup.Props & {
  side?: "top" | "right" | "bottom" | "left"
  showCloseButton?: boolean
}) {
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Popup
        data-slot="sheet-content"
        data-side={side}
        className={cn(
          "s:fixed s:z-50 s:flex s:flex-col s:gap-4 s:bg-popover s:bg-clip-padding s:text-sm s:text-popover-foreground s:shadow-lg s:transition s:duration-200 s:ease-in-out s:data-ending-style:opacity-0 s:data-starting-style:opacity-0 s:data-[side=bottom]:inset-x-0 s:data-[side=bottom]:bottom-0 s:data-[side=bottom]:h-auto s:data-[side=bottom]:border-t s:data-[side=bottom]:data-ending-style:translate-y-[2.5rem] s:data-[side=bottom]:data-starting-style:translate-y-[2.5rem] s:data-[side=left]:inset-y-0 s:data-[side=left]:left-0 s:data-[side=left]:h-full s:data-[side=left]:w-3/4 s:data-[side=left]:border-r s:data-[side=left]:data-ending-style:translate-x-[-2.5rem] s:data-[side=left]:data-starting-style:translate-x-[-2.5rem] s:data-[side=right]:inset-y-0 s:data-[side=right]:right-0 s:data-[side=right]:h-full s:data-[side=right]:w-3/4 s:data-[side=right]:border-l s:data-[side=right]:data-ending-style:translate-x-[2.5rem] s:data-[side=right]:data-starting-style:translate-x-[2.5rem] s:data-[side=top]:inset-x-0 s:data-[side=top]:top-0 s:data-[side=top]:h-auto s:data-[side=top]:border-b s:data-[side=top]:data-ending-style:translate-y-[-2.5rem] s:data-[side=top]:data-starting-style:translate-y-[-2.5rem] s:data-[side=left]:sm:max-w-sm s:data-[side=right]:sm:max-w-sm",
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close
            data-slot="sheet-close"
            render={
              <Button
                variant="ghost"
                className="s:absolute s:top-3 s:right-3"
                size="icon-sm"
              />
            }
          >
            <XIcon
            />
            <span className="s:sr-only">Close</span>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Popup>
    </SheetPortal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("s:flex s:flex-col s:gap-0.5 s:p-4", className)}
      {...props}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("s:mt-auto s:flex s:flex-col s:gap-2 s:p-4", className)}
      {...props}
    />
  )
}

function SheetTitle({ className, ...props }: SheetPrimitive.Title.Props) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn(
        "s: s:text-base s:font-medium s:text-foreground",
        className
      )}
      {...props}
    />
  )
}

function SheetDescription({
  className,
  ...props
}: SheetPrimitive.Description.Props) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("s:text-sm s:text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
