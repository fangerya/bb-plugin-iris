import * as React from "react"
import { cn } from "@/site/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "s:flex s:field-sizing-content s:min-h-16 s:w-full s:rounded-lg s:border s:border-input s:bg-transparent s:px-2.5 s:py-2 s:text-base s:transition-colors s:outline-none s:placeholder:text-muted-foreground s:focus-visible:border-ring s:focus-visible:ring-3 s:focus-visible:ring-ring/50 s:disabled:cursor-not-allowed s:disabled:bg-input/50 s:disabled:opacity-50 s:aria-invalid:border-destructive s:aria-invalid:ring-3 s:aria-invalid:ring-destructive/20 s:md:text-sm s:dark:bg-input/30 s:dark:disabled:bg-input/80 s:dark:aria-invalid:border-destructive/50 s:dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
