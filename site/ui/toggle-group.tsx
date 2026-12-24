import * as React from "react"
import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group"
import { type VariantProps } from "class-variance-authority"
import { cn } from "@/site/lib/utils"

import { toggleVariants } from "@/site/ui/toggle"

const ToggleGroupContext = React.createContext<
  VariantProps<typeof toggleVariants> & {
    spacing?: number
    orientation?: "horizontal" | "vertical"
  }
>({
  size: "default",
  variant: "default",
  spacing: 2,
  orientation: "horizontal",
})

function ToggleGroup({
  className,
  variant,
  size,
  spacing = 2,
  orientation = "horizontal",
  children,
  ...props
}: ToggleGroupPrimitive.Props &
  VariantProps<typeof toggleVariants> & {
    spacing?: number
    orientation?: "horizontal" | "vertical"
  }) {
  return (
    <ToggleGroupPrimitive
      data-slot="toggle-group"
      data-variant={variant}
      data-size={size}
      data-spacing={spacing}
      data-orientation={orientation}
      style={{ "--gap": spacing } as React.CSSProperties}
      className={cn(
        "s:group/toggle-group s:flex s:w-fit s:flex-row s:items-center s:gap-[--spacing(var(--gap))] s:rounded-lg s:data-[size=sm]:rounded-[min(var(--radius-md),10px)] s:data-vertical:flex-col s:data-vertical:items-stretch",
        className
      )}
      {...props}
    >
      <ToggleGroupContext.Provider
        value={{ variant, size, spacing, orientation }}
      >
        {children}
      </ToggleGroupContext.Provider>
    </ToggleGroupPrimitive>
  )
}

function ToggleGroupItem({
  className,
  children,
  variant = "default",
  size = "default",
  ...props
}: TogglePrimitive.Props & VariantProps<typeof toggleVariants>) {
  const context = React.useContext(ToggleGroupContext)

  return (
    <TogglePrimitive
      data-slot="toggle-group-item"
      data-variant={context.variant || variant}
      data-size={context.size || size}
      data-spacing={context.spacing}
      className={cn(
        "s:shrink-0 s:group-data-[spacing=0]/toggle-group:rounded-none s:group-data-[spacing=0]/toggle-group:px-2 s:focus:z-10 s:focus-visible:z-10 s:group-data-[spacing=0]/toggle-group:has-data-[icon=inline-end]:pr-1.5 s:group-data-[spacing=0]/toggle-group:has-data-[icon=inline-start]:pl-1.5 s:group-data-horizontal/toggle-group:data-[spacing=0]:first:rounded-l-lg s:group-data-vertical/toggle-group:data-[spacing=0]:first:rounded-t-lg s:group-data-horizontal/toggle-group:data-[spacing=0]:last:rounded-r-lg s:group-data-vertical/toggle-group:data-[spacing=0]:last:rounded-b-lg s:group-data-horizontal/toggle-group:data-[spacing=0]:data-[variant=outline]:border-l-0 s:group-data-vertical/toggle-group:data-[spacing=0]:data-[variant=outline]:border-t-0 s:group-data-horizontal/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-l s:group-data-vertical/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-t",
        toggleVariants({
          variant: context.variant || variant,
          size: context.size || size,
        }),
        className
      )}
      {...props}
    >
      {children}
    </TogglePrimitive>
  )
}

export { ToggleGroup, ToggleGroupItem }
