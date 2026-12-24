import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/site/lib/utils"

const toggleVariants = cva(
  "s:group/toggle s:inline-flex s:items-center s:justify-center s:gap-1 s:rounded-lg s:text-sm s:font-medium s:whitespace-nowrap s:transition-all s:outline-none s:hover:bg-muted s:hover:text-foreground s:focus-visible:border-ring s:focus-visible:ring-[3px] s:focus-visible:ring-ring/50 s:disabled:pointer-events-none s:disabled:opacity-50 s:aria-invalid:border-destructive s:aria-invalid:ring-destructive/20 s:aria-pressed:bg-muted s:data-[state=on]:bg-muted s:dark:aria-invalid:ring-destructive/40 s:[&_svg]:pointer-events-none s:[&_svg]:shrink-0 s:[&_svg:not([class*=size-])]:size-4",
  {
    variants: {
      variant: {
        default: "s:bg-transparent",
        outline: "s:border s:border-input s:bg-transparent s:hover:bg-muted",
      },
      size: {
        default:
          "s:h-8 s:min-w-8 s:px-2.5 s:has-data-[icon=inline-end]:pr-2 s:has-data-[icon=inline-start]:pl-2",
        sm: "s:h-7 s:min-w-7 s:rounded-[min(var(--radius-md),12px)] s:px-2.5 s:text-[0.8rem] s:has-data-[icon=inline-end]:pr-1.5 s:has-data-[icon=inline-start]:pl-1.5 s:[&_svg:not([class*=size-])]:size-3.5",
        lg: "s:h-9 s:min-w-9 s:px-2.5 s:has-data-[icon=inline-end]:pr-2 s:has-data-[icon=inline-start]:pl-2",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Toggle({
  className,
  variant = "default",
  size = "default",
  ...props
}: TogglePrimitive.Props & VariantProps<typeof toggleVariants>) {
  return (
    <TogglePrimitive
      data-slot="toggle"
      className={cn(toggleVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Toggle, toggleVariants }
