"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/site/lib/utils"

import { Button } from "@/site/ui/button"
import { Input } from "@/site/ui/input"
import { Textarea } from "@/site/ui/textarea"

function InputGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="input-group"
      role="group"
      className={cn(
        "s:group/input-group s:relative s:flex s:h-8 s:w-full s:min-w-0 s:items-center s:rounded-lg s:border s:border-input s:transition-colors s:outline-none s:in-data-[slot=combobox-content]:focus-within:border-inherit s:in-data-[slot=combobox-content]:focus-within:ring-0 s:has-[>[data-align=block-end]]:h-auto s:has-[>[data-align=block-end]]:flex-col s:has-[>[data-align=block-start]]:h-auto s:has-[>[data-align=block-start]]:flex-col s:has-[>textarea]:h-auto s:dark:bg-input/30 s:has-disabled:[&:not(:has([popover]_:disabled))]:bg-input/50 s:has-disabled:[&:not(:has([popover]_:disabled))]:opacity-50 s:dark:has-disabled:[&:not(:has([popover]_:disabled))]:bg-input/80 s:has-[[data-slot=input-group-control]:focus-visible]:[&:not(:has([popover]_[data-slot=input-group-control]:focus-visible))]:border-ring s:has-[[data-slot=input-group-control]:focus-visible]:[&:not(:has([popover]_[data-slot=input-group-control]:focus-visible))]:ring-3 s:has-[[data-slot=input-group-control]:focus-visible]:[&:not(:has([popover]_[data-slot=input-group-control]:focus-visible))]:ring-ring/50 s:has-[[data-slot][aria-invalid=true]]:[&:not(:has([popover]_[data-slot][aria-invalid=true]))]:border-destructive s:has-[[data-slot][aria-invalid=true]]:[&:not(:has([popover]_[data-slot][aria-invalid=true]))]:ring-3 s:has-[[data-slot][aria-invalid=true]]:[&:not(:has([popover]_[data-slot][aria-invalid=true]))]:ring-destructive/20 s:dark:has-[[data-slot][aria-invalid=true]]:[&:not(:has([popover]_[data-slot][aria-invalid=true]))]:ring-destructive/40 s:has-[>[data-align=block-end]]:[&>input]:pt-3 s:has-[>[data-align=block-start]]:[&>input]:pb-3 s:has-[>[data-align=inline-end]]:[&>input]:pr-1.5 s:has-[>[data-align=inline-start]]:[&>input]:pl-1.5",
        className
      )}
      {...props}
    />
  )
}

const inputGroupAddonVariants = cva(
  "s:flex s:h-auto s:cursor-text s:items-center s:justify-center s:gap-2 s:py-1.5 s:text-sm s:font-medium s:text-muted-foreground s:select-none s:group-data-[disabled=true]/input-group:opacity-50 s:[&>kbd]:rounded-[calc(var(--radius)-5px)] s:[&>svg:not([class*=size-])]:size-4",
  {
    variants: {
      align: {
        "inline-start":
          "s:order-first s:pl-2 s:has-[>button]:ml-[-0.3rem] s:has-[>kbd]:ml-[-0.15rem]",
        "inline-end":
          "s:order-last s:pr-2 s:has-[>button]:mr-[-0.3rem] s:has-[>kbd]:mr-[-0.15rem]",
        "block-start":
          "s:order-first s:w-full s:justify-start s:px-2.5 s:pt-2 s:group-has-[>input]/input-group:pt-2 s:[.border-b]:pb-2",
        "block-end":
          "s:order-last s:w-full s:justify-start s:px-2.5 s:pb-2 s:group-has-[>input]/input-group:pb-2 s:[.border-t]:pt-2",
      },
    },
    defaultVariants: {
      align: "inline-start",
    },
  }
)

function InputGroupAddon({
  className,
  align = "inline-start",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof inputGroupAddonVariants>) {
  return (
    <div
      role="group"
      data-slot="input-group-addon"
      data-align={align}
      className={cn(inputGroupAddonVariants({ align }), className)}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("button")) {
          return
        }
        e.currentTarget.parentElement?.querySelector("input")?.focus()
      }}
      {...props}
    />
  )
}

const inputGroupButtonVariants = cva(
  "s:flex s:items-center s:gap-2 s:text-sm s:shadow-none",
  {
    variants: {
      size: {
        xs: "s:h-6 s:gap-1 s:rounded-[calc(var(--radius)-3px)] s:px-1.5 s:[&>svg:not([class*=size-])]:size-3.5",
        sm: "s:",
        "icon-xs":
          "s:size-6 s:rounded-[calc(var(--radius)-3px)] s:p-0 s:has-[>svg]:p-0",
        "icon-sm": "s:size-8 s:p-0 s:has-[>svg]:p-0",
      },
    },
    defaultVariants: {
      size: "xs",
    },
  }
)

function InputGroupButton({
  className,
  type = "button",
  variant = "ghost",
  size = "xs",
  ...props
}: Omit<React.ComponentProps<typeof Button>, "size" | "type"> &
  VariantProps<typeof inputGroupButtonVariants> & {
    type?: "button" | "submit" | "reset"
  }) {
  return (
    <Button
      type={type}
      data-size={size}
      variant={variant}
      className={cn(inputGroupButtonVariants({ size }), className)}
      {...props}
    />
  )
}

function InputGroupText({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "s:flex s:items-center s:gap-2 s:text-sm s:text-muted-foreground s:[&_svg]:pointer-events-none s:[&_svg:not([class*=size-])]:size-4",
        className
      )}
      {...props}
    />
  )
}

function InputGroupInput({
  className,
  ...props
}: React.ComponentProps<"input">) {
  return (
    <Input
      data-slot="input-group-control"
      className={cn(
        "s:flex-1 s:rounded-none s:border-0 s:bg-transparent s:shadow-none s:ring-0 s:focus-visible:ring-0 s:disabled:bg-transparent s:aria-invalid:ring-0 s:dark:bg-transparent s:dark:disabled:bg-transparent",
        className
      )}
      {...props}
    />
  )
}

function InputGroupTextarea({
  className,
  ...props
}: React.ComponentProps<"textarea">) {
  return (
    <Textarea
      data-slot="input-group-control"
      className={cn(
        "s:flex-1 s:resize-none s:rounded-none s:border-0 s:bg-transparent s:py-2 s:shadow-none s:ring-0 s:focus-visible:ring-0 s:disabled:bg-transparent s:aria-invalid:ring-0 s:dark:bg-transparent s:dark:disabled:bg-transparent",
        className
      )}
      {...props}
    />
  )
}

export {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupInput,
  InputGroupTextarea,
}
