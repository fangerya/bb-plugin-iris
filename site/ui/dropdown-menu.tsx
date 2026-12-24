"use client"

import * as React from "react"
import { Menu as MenuPrimitive } from "@base-ui/react/menu"
import { cn } from "@/site/lib/utils"
import { ChevronRightIcon, CheckIcon } from "lucide-react"

function DropdownMenu({ ...props }: MenuPrimitive.Root.Props) {
  return <MenuPrimitive.Root data-slot="dropdown-menu" {...props} />
}

function DropdownMenuPortal({ ...props }: MenuPrimitive.Portal.Props) {
  return <MenuPrimitive.Portal data-slot="dropdown-menu-portal" {...props} />
}

function DropdownMenuTrigger({ ...props }: MenuPrimitive.Trigger.Props) {
  return <MenuPrimitive.Trigger data-slot="dropdown-menu-trigger" {...props} />
}

function DropdownMenuContent({
  align = "start",
  alignOffset = 0,
  side = "bottom",
  sideOffset = 4,
  className,
  ...props
}: MenuPrimitive.Popup.Props &
  Pick<
    MenuPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  >) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Positioner
        className="s:isolate s:z-50 s:outline-none"
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
      >
        <MenuPrimitive.Popup
          data-slot="dropdown-menu-content"
          className={cn("s: s: s:z-50 s:max-h-(--available-height) s:w-(--anchor-width) s:min-w-32 s:origin-(--transform-origin) s:overflow-x-hidden s:overflow-y-auto s:rounded-lg s:bg-popover s:p-1 s:text-popover-foreground s:shadow-md s:ring-1 s:ring-foreground/10 s:duration-100 s:outline-none s:data-[side=bottom]:slide-in-from-top-2 s:data-[side=inline-end]:slide-in-from-left-2 s:data-[side=inline-start]:slide-in-from-right-2 s:data-[side=left]:slide-in-from-right-2 s:data-[side=right]:slide-in-from-left-2 s:data-[side=top]:slide-in-from-bottom-2 s:data-open:animate-in s:data-open:fade-in-0 s:data-open:zoom-in-95 s:data-closed:animate-out s:data-closed:overflow-hidden s:data-closed:fade-out-0 s:data-closed:zoom-out-95", className )}
          {...props}
        />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  )
}

function DropdownMenuGroup({ ...props }: MenuPrimitive.Group.Props) {
  return <MenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />
}

function DropdownMenuLabel({
  className,
  inset,
  ...props
}: MenuPrimitive.GroupLabel.Props & {
  inset?: boolean
}) {
  return (
    <MenuPrimitive.GroupLabel
      data-slot="dropdown-menu-label"
      data-inset={inset}
      className={cn(
        "s:px-1.5 s:py-1 s:text-xs s:font-medium s:text-muted-foreground s:data-inset:pl-7",
        className
      )}
      {...props}
    />
  )
}

function DropdownMenuItem({
  className,
  inset,
  variant = "default",
  ...props
}: MenuPrimitive.Item.Props & {
  inset?: boolean
  variant?: "default" | "destructive"
}) {
  return (
    <MenuPrimitive.Item
      data-slot="dropdown-menu-item"
      data-inset={inset}
      data-variant={variant}
      className={cn(
        "s:group/dropdown-menu-item s:relative s:flex s:cursor-default s:items-center s:gap-1.5 s:rounded-md s:px-1.5 s:py-1 s:text-sm s:outline-hidden s:select-none s:focus:bg-accent s:focus:text-accent-foreground s:not-data-[variant=destructive]:focus:**:text-accent-foreground s:data-inset:pl-7 s:data-[variant=destructive]:text-destructive s:data-[variant=destructive]:focus:bg-destructive/10 s:data-[variant=destructive]:focus:text-destructive s:dark:data-[variant=destructive]:focus:bg-destructive/20 s:data-disabled:pointer-events-none s:data-disabled:opacity-50 s:[&_svg]:pointer-events-none s:[&_svg]:shrink-0 s:[&_svg:not([class*=size-])]:size-4 s:data-[variant=destructive]:*:[svg]:text-destructive",
        className
      )}
      {...props}
    />
  )
}

function DropdownMenuSub({ ...props }: MenuPrimitive.SubmenuRoot.Props) {
  return <MenuPrimitive.SubmenuRoot data-slot="dropdown-menu-sub" {...props} />
}

function DropdownMenuSubTrigger({
  className,
  inset,
  children,
  ...props
}: MenuPrimitive.SubmenuTrigger.Props & {
  inset?: boolean
}) {
  return (
    <MenuPrimitive.SubmenuTrigger
      data-slot="dropdown-menu-sub-trigger"
      data-inset={inset}
      className={cn(
        "s:flex s:cursor-default s:items-center s:gap-1.5 s:rounded-md s:px-1.5 s:py-1 s:text-sm s:outline-hidden s:select-none s:focus:bg-accent s:focus:text-accent-foreground s:not-data-[variant=destructive]:focus:**:text-accent-foreground s:data-inset:pl-7 s:data-popup-open:bg-accent s:data-popup-open:text-accent-foreground s:data-open:bg-accent s:data-open:text-accent-foreground s:[&_svg]:pointer-events-none s:[&_svg]:shrink-0 s:[&_svg:not([class*=size-])]:size-4",
        className
      )}
      {...props}
    >
      {children}
      <ChevronRightIcon className="s:ml-auto" />
    </MenuPrimitive.SubmenuTrigger>
  )
}

function DropdownMenuSubContent({
  align = "start",
  alignOffset = -3,
  side = "right",
  sideOffset = 0,
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuContent>) {
  return (
    <DropdownMenuContent
      data-slot="dropdown-menu-sub-content"
      className={cn("s: s: s:w-auto s:min-w-[96px] s:rounded-lg s:bg-popover s:p-1 s:text-popover-foreground s:shadow-lg s:ring-1 s:ring-foreground/10 s:duration-100 s:data-[side=bottom]:slide-in-from-top-2 s:data-[side=left]:slide-in-from-right-2 s:data-[side=right]:slide-in-from-left-2 s:data-[side=top]:slide-in-from-bottom-2 s:data-open:animate-in s:data-open:fade-in-0 s:data-open:zoom-in-95 s:data-closed:animate-out s:data-closed:fade-out-0 s:data-closed:zoom-out-95", className )}
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      {...props}
    />
  )
}

function DropdownMenuCheckboxItem({
  className,
  children,
  checked,
  inset,
  ...props
}: MenuPrimitive.CheckboxItem.Props & {
  inset?: boolean
}) {
  return (
    <MenuPrimitive.CheckboxItem
      data-slot="dropdown-menu-checkbox-item"
      data-inset={inset}
      className={cn(
        "s:relative s:flex s:cursor-default s:items-center s:gap-1.5 s:rounded-md s:py-1 s:pr-8 s:pl-1.5 s:text-sm s:outline-hidden s:select-none s:focus:bg-accent s:focus:text-accent-foreground s:focus:**:text-accent-foreground s:data-inset:pl-7 s:data-disabled:pointer-events-none s:data-disabled:opacity-50 s:[&_svg]:pointer-events-none s:[&_svg]:shrink-0 s:[&_svg:not([class*=size-])]:size-4",
        className
      )}
      checked={checked}
      {...props}
    >
      <span
        className="s:pointer-events-none s:absolute s:right-2 s:flex s:items-center s:justify-center"
        data-slot="dropdown-menu-checkbox-item-indicator"
      >
        <MenuPrimitive.CheckboxItemIndicator>
          <CheckIcon
          />
        </MenuPrimitive.CheckboxItemIndicator>
      </span>
      {children}
    </MenuPrimitive.CheckboxItem>
  )
}

function DropdownMenuRadioGroup({ ...props }: MenuPrimitive.RadioGroup.Props) {
  return (
    <MenuPrimitive.RadioGroup
      data-slot="dropdown-menu-radio-group"
      {...props}
    />
  )
}

function DropdownMenuRadioItem({
  className,
  children,
  inset,
  ...props
}: MenuPrimitive.RadioItem.Props & {
  inset?: boolean
}) {
  return (
    <MenuPrimitive.RadioItem
      data-slot="dropdown-menu-radio-item"
      data-inset={inset}
      className={cn(
        "s:relative s:flex s:cursor-default s:items-center s:gap-1.5 s:rounded-md s:py-1 s:pr-8 s:pl-1.5 s:text-sm s:outline-hidden s:select-none s:focus:bg-accent s:focus:text-accent-foreground s:focus:**:text-accent-foreground s:data-inset:pl-7 s:data-disabled:pointer-events-none s:data-disabled:opacity-50 s:[&_svg]:pointer-events-none s:[&_svg]:shrink-0 s:[&_svg:not([class*=size-])]:size-4",
        className
      )}
      {...props}
    >
      <span
        className="s:pointer-events-none s:absolute s:right-2 s:flex s:items-center s:justify-center"
        data-slot="dropdown-menu-radio-item-indicator"
      >
        <MenuPrimitive.RadioItemIndicator>
          <CheckIcon
          />
        </MenuPrimitive.RadioItemIndicator>
      </span>
      {children}
    </MenuPrimitive.RadioItem>
  )
}

function DropdownMenuSeparator({
  className,
  ...props
}: MenuPrimitive.Separator.Props) {
  return (
    <MenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      className={cn("s:-mx-1 s:my-1 s:h-px s:bg-border", className)}
      {...props}
    />
  )
}

function DropdownMenuShortcut({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={cn(
        "s:ml-auto s:text-xs s:tracking-widest s:text-muted-foreground s:group-focus/dropdown-menu-item:text-accent-foreground",
        className
      )}
      {...props}
    />
  )
}

export {
  DropdownMenu,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
}
