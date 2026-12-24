import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip"
import { cn } from "@/site/lib/utils"

function TooltipProvider({
  delay = 0,
  ...props
}: TooltipPrimitive.Provider.Props) {
  return (
    <TooltipPrimitive.Provider
      data-slot="tooltip-provider"
      delay={delay}
      {...props}
    />
  )
}

function Tooltip({ ...props }: TooltipPrimitive.Root.Props) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />
}

function TooltipTrigger({ ...props }: TooltipPrimitive.Trigger.Props) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />
}

function TooltipContent({
  className,
  side = "top",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  children,
  ...props
}: TooltipPrimitive.Popup.Props &
  Pick<
    TooltipPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  >) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        className="s:isolate s:z-50"
      >
        <TooltipPrimitive.Popup
          data-slot="tooltip-content"
          className={cn(
            "s:z-50 s:inline-flex s:w-fit s:max-w-xs s:origin-(--transform-origin) s:items-center s:gap-1.5 s:rounded-md s:bg-foreground s:px-3 s:py-1.5 s:text-xs s:text-background s:has-data-[slot=kbd]:pr-1.5 s:data-[side=bottom]:slide-in-from-top-2 s:data-[side=inline-end]:slide-in-from-left-2 s:data-[side=inline-start]:slide-in-from-right-2 s:data-[side=left]:slide-in-from-right-2 s:data-[side=right]:slide-in-from-left-2 s:data-[side=top]:slide-in-from-bottom-2 s:**:data-[slot=kbd]:relative s:**:data-[slot=kbd]:isolate s:**:data-[slot=kbd]:z-50 s:**:data-[slot=kbd]:rounded-sm s:data-[state=delayed-open]:animate-in s:data-[state=delayed-open]:fade-in-0 s:data-[state=delayed-open]:zoom-in-95 s:data-open:animate-in s:data-open:fade-in-0 s:data-open:zoom-in-95 s:data-closed:animate-out s:data-closed:fade-out-0 s:data-closed:zoom-out-95",
            className
          )}
          {...props}
        >
          {children}
          <TooltipPrimitive.Arrow className="s:z-50 s:size-2.5 s:translate-y-[calc(-50%-2px)] s:rotate-45 s:rounded-[2px] s:bg-foreground s:fill-foreground s:data-[side=bottom]:top-1 s:data-[side=inline-end]:top-1/2! s:data-[side=inline-end]:-left-1 s:data-[side=inline-end]:-translate-y-1/2 s:data-[side=inline-start]:top-1/2! s:data-[side=inline-start]:-right-1 s:data-[side=inline-start]:-translate-y-1/2 s:data-[side=left]:top-1/2! s:data-[side=left]:-right-1 s:data-[side=left]:-translate-y-1/2 s:data-[side=right]:top-1/2! s:data-[side=right]:-left-1 s:data-[side=right]:-translate-y-1/2 s:data-[side=top]:-bottom-2.5" />
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  )
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }
