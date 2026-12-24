import * as React from "react"
import { Command as CommandPrimitive } from "cmdk"
import { cn } from "@/site/lib/utils"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/site/ui/dialog"
import {
  InputGroup,
  InputGroupAddon,
} from "@/site/ui/input-group"
import { SearchIcon, CheckIcon } from "lucide-react"

function Command({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive>) {
  return (
    <CommandPrimitive
      data-slot="command"
      className={cn(
        "s:flex s:size-full s:flex-col s:overflow-hidden s:rounded-xl! s:bg-popover s:p-1 s:text-popover-foreground",
        className
      )}
      {...props}
    />
  )
}

function CommandDialog({
  title = "Command Palette",
  description = "Search for a command to run...",
  children,
  className,
  showCloseButton = false,
  ...props
}: Omit<React.ComponentProps<typeof Dialog>, "children"> & {
  title?: string
  description?: string
  className?: string
  showCloseButton?: boolean
  children: React.ReactNode
}) {
  return (
    <Dialog {...props}>
      <DialogHeader className="s:sr-only">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <DialogContent
        className={cn(
          "s:top-1/3 s:translate-y-0 s:overflow-hidden s:rounded-xl! s:p-0",
          className
        )}
        showCloseButton={showCloseButton}
      >
        {children}
      </DialogContent>
    </Dialog>
  )
}

function CommandInput({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Input>) {
  return (
    <div data-slot="command-input-wrapper" className="s:p-1 s:pb-0">
      <InputGroup className="s:h-8! s:rounded-lg! s:border-input/30 s:bg-input/30 s:shadow-none! s:*:data-[slot=input-group-addon]:pl-2!">
        <CommandPrimitive.Input
          data-slot="command-input"
          className={cn(
            "s:w-full s:text-sm s:outline-hidden s:disabled:cursor-not-allowed s:disabled:opacity-50",
            className
          )}
          {...props}
        />
        <InputGroupAddon>
          <SearchIcon className="s:size-4 s:shrink-0 s:opacity-50" />
        </InputGroupAddon>
      </InputGroup>
    </div>
  )
}

function CommandList({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.List>) {
  return (
    <CommandPrimitive.List
      data-slot="command-list"
      className={cn(
        "s:no-scrollbar s:max-h-72 s:scroll-py-1 s:overflow-x-hidden s:overflow-y-auto s:outline-none",
        className
      )}
      {...props}
    />
  )
}

function CommandEmpty({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Empty>) {
  return (
    <CommandPrimitive.Empty
      data-slot="command-empty"
      className={cn("s:py-6 s:text-center s:text-sm", className)}
      {...props}
    />
  )
}

function CommandGroup({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Group>) {
  return (
    <CommandPrimitive.Group
      data-slot="command-group"
      className={cn(
        "s:overflow-hidden s:p-1 s:text-foreground s:**:[[cmdk-group-heading]]:px-2 s:**:[[cmdk-group-heading]]:py-1.5 s:**:[[cmdk-group-heading]]:text-xs s:**:[[cmdk-group-heading]]:font-medium s:**:[[cmdk-group-heading]]:text-muted-foreground",
        className
      )}
      {...props}
    />
  )
}

function CommandSeparator({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Separator>) {
  return (
    <CommandPrimitive.Separator
      data-slot="command-separator"
      className={cn("s:-mx-1 s:h-px s:bg-border", className)}
      {...props}
    />
  )
}

function CommandItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Item>) {
  return (
    <CommandPrimitive.Item
      data-slot="command-item"
      className={cn(
        "s:group/command-item s:relative s:flex s:cursor-default s:items-center s:gap-2 s:rounded-sm s:px-2 s:py-1.5 s:text-sm s:outline-hidden s:select-none s:in-data-[slot=dialog-content]:rounded-lg! s:data-[disabled=true]:pointer-events-none s:data-[disabled=true]:opacity-50 s:data-selected:bg-muted s:data-selected:text-foreground s:[&_svg]:pointer-events-none s:[&_svg]:shrink-0 s:[&_svg:not([class*=size-])]:size-4 s:data-selected:*:[svg]:text-foreground",
        className
      )}
      {...props}
    >
      {children}
      <CheckIcon className="s:ml-auto s:opacity-0 s:group-has-data-[slot=command-shortcut]/command-item:hidden s:group-data-[checked=true]/command-item:opacity-100" />
    </CommandPrimitive.Item>
  )
}

function CommandShortcut({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="command-shortcut"
      className={cn(
        "s:ml-auto s:text-xs s:tracking-widest s:text-muted-foreground s:group-data-selected/command-item:text-foreground",
        className
      )}
      {...props}
    />
  )
}

export {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandSeparator,
}
