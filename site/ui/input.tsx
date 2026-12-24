import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "@/site/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "s:h-8 s:w-full s:min-w-0 s:rounded-lg s:border s:border-input s:bg-transparent s:px-2.5 s:py-1 s:text-base s:transition-colors s:outline-none s:file:inline-flex s:file:h-6 s:file:border-0 s:file:bg-transparent s:file:text-sm s:file:font-medium s:file:text-foreground s:placeholder:text-muted-foreground s:focus-visible:border-ring s:focus-visible:ring-3 s:focus-visible:ring-ring/50 s:disabled:pointer-events-none s:disabled:cursor-not-allowed s:disabled:bg-input/50 s:disabled:opacity-50 s:aria-invalid:border-destructive s:aria-invalid:ring-3 s:aria-invalid:ring-destructive/20 s:md:text-sm s:dark:bg-input/30 s:dark:disabled:bg-input/80 s:dark:aria-invalid:border-destructive/50 s:dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Input }
