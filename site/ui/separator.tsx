"use client"

import { Separator as SeparatorPrimitive } from "@base-ui/react/separator"
import { cn } from "@/site/lib/utils"

function Separator({
  className,
  orientation = "horizontal",
  ...props
}: SeparatorPrimitive.Props) {
  return (
    <SeparatorPrimitive
      data-slot="separator"
      orientation={orientation}
      className={cn(
        "s:shrink-0 s:bg-border s:data-horizontal:h-px s:data-horizontal:w-full s:data-vertical:w-px s:data-vertical:self-stretch",
        className
      )}
      {...props}
    />
  )
}

export { Separator }
