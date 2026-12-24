import { cn } from "@/site/lib/utils"

function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        "s:pointer-events-none s:inline-flex s:h-5 s:w-fit s:min-w-5 s:items-center s:justify-center s:gap-1 s:rounded-sm s:bg-muted s:px-1 s:font-sans s:text-xs s:font-medium s:text-muted-foreground s:select-none s:in-data-[slot=tooltip-content]:bg-background/20 s:in-data-[slot=tooltip-content]:text-background s:dark:in-data-[slot=tooltip-content]:bg-background/10 s:[&_svg:not([class*=size-])]:size-3",
        className
      )}
      {...props}
    />
  )
}

function KbdGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <kbd
      data-slot="kbd-group"
      className={cn("s:inline-flex s:items-center s:gap-1", className)}
      {...props}
    />
  )
}

export { Kbd, KbdGroup }
