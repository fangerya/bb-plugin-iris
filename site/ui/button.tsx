import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/site/lib/utils"

const buttonVariants = cva(
  "s:group/button s:inline-flex s:shrink-0 s:items-center s:justify-center s:rounded-lg s:border s:border-transparent s:bg-clip-padding s:text-sm s:font-medium s:whitespace-nowrap s:transition-all s:outline-none s:select-none s:focus-visible:border-ring s:focus-visible:ring-3 s:focus-visible:ring-ring/50 s:active:not-aria-[haspopup]:translate-y-px s:disabled:pointer-events-none s:disabled:opacity-50 s:aria-invalid:border-destructive s:aria-invalid:ring-3 s:aria-invalid:ring-destructive/20 s:dark:aria-invalid:border-destructive/50 s:dark:aria-invalid:ring-destructive/40 s:[&_svg]:pointer-events-none s:[&_svg]:shrink-0 s:[&_svg:not([class*=size-])]:size-4",
  {
    variants: {
      variant: {
        default: "s:bg-primary s:text-primary-foreground s:hover:bg-primary/80",
        outline:
          "s:border-border s:bg-background s:hover:bg-muted s:hover:text-foreground s:aria-expanded:bg-muted s:aria-expanded:text-foreground s:dark:border-input s:dark:bg-input/30 s:dark:hover:bg-input/50",
        secondary:
          "s:bg-secondary s:text-secondary-foreground s:hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] s:aria-expanded:bg-secondary s:aria-expanded:text-secondary-foreground",
        ghost:
          "s:hover:bg-muted s:hover:text-foreground s:aria-expanded:bg-muted s:aria-expanded:text-foreground s:dark:hover:bg-muted/50",
        destructive:
          "s:bg-destructive/10 s:text-destructive s:hover:bg-destructive/20 s:focus-visible:border-destructive/40 s:focus-visible:ring-destructive/20 s:dark:bg-destructive/20 s:dark:hover:bg-destructive/30 s:dark:focus-visible:ring-destructive/40",
        link: "s:text-primary s:underline-offset-4 s:hover:underline",
      },
      size: {
        default:
          "s:h-8 s:gap-1.5 s:px-2.5 s:has-data-[icon=inline-end]:pr-2 s:has-data-[icon=inline-start]:pl-2",
        xs: "s:h-6 s:gap-1 s:rounded-[min(var(--radius-md),10px)] s:px-2 s:text-xs s:in-data-[slot=button-group]:rounded-lg s:has-data-[icon=inline-end]:pr-1.5 s:has-data-[icon=inline-start]:pl-1.5 s:[&_svg:not([class*=size-])]:size-3",
        sm: "s:h-7 s:gap-1 s:rounded-[min(var(--radius-md),12px)] s:px-2.5 s:text-[0.8rem] s:in-data-[slot=button-group]:rounded-lg s:has-data-[icon=inline-end]:pr-1.5 s:has-data-[icon=inline-start]:pl-1.5 s:[&_svg:not([class*=size-])]:size-3.5",
        lg: "s:h-9 s:gap-1.5 s:px-2.5 s:has-data-[icon=inline-end]:pr-2 s:has-data-[icon=inline-start]:pl-2",
        icon: "s:size-8",
        "icon-xs":
          "s:size-6 s:rounded-[min(var(--radius-md),10px)] s:in-data-[slot=button-group]:rounded-lg s:[&_svg:not([class*=size-])]:size-3",
        "icon-sm":
          "s:size-7 s:rounded-[min(var(--radius-md),12px)] s:in-data-[slot=button-group]:rounded-lg",
        "icon-lg": "s:size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
