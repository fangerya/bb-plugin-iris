"use client"

import { Tabs as TabsPrimitive } from "@base-ui/react/tabs"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/site/lib/utils"

function Tabs({
  className,
  orientation = "horizontal",
  ...props
}: TabsPrimitive.Root.Props) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      className={cn(
        "s:group/tabs s:flex s:gap-2 s:data-horizontal:flex-col",
        className
      )}
      {...props}
    />
  )
}

const tabsListVariants = cva(
  "s:group/tabs-list s:inline-flex s:w-fit s:items-center s:justify-center s:rounded-lg s:p-[3px] s:text-muted-foreground s:group-data-horizontal/tabs:h-8 s:group-data-vertical/tabs:h-fit s:group-data-vertical/tabs:flex-col s:data-[variant=line]:rounded-none",
  {
    variants: {
      variant: {
        default: "s:bg-muted",
        line: "s:gap-1 s:bg-transparent",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function TabsList({
  className,
  variant = "default",
  ...props
}: TabsPrimitive.List.Props & VariantProps<typeof tabsListVariants>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    />
  )
}

function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        "s:relative s:inline-flex s:h-[calc(100%-1px)] s:flex-1 s:items-center s:justify-center s:gap-1.5 s:rounded-md s:border s:border-transparent s:px-1.5 s:py-0.5 s:text-sm s:font-medium s:whitespace-nowrap s:text-foreground/60 s:transition-all s:group-data-vertical/tabs:w-full s:group-data-vertical/tabs:justify-start s:hover:text-foreground s:focus-visible:border-ring s:focus-visible:ring-[3px] s:focus-visible:ring-ring/50 s:focus-visible:outline-1 s:focus-visible:outline-ring s:disabled:pointer-events-none s:disabled:opacity-50 s:has-data-[icon=inline-end]:pr-1 s:has-data-[icon=inline-start]:pl-1 s:aria-disabled:pointer-events-none s:aria-disabled:opacity-50 s:dark:text-muted-foreground s:dark:hover:text-foreground s:group-data-[variant=default]/tabs-list:data-active:shadow-sm s:group-data-[variant=line]/tabs-list:data-active:shadow-none s:[&_svg]:pointer-events-none s:[&_svg]:shrink-0 s:[&_svg:not([class*=size-])]:size-4",
        "s:group-data-[variant=line]/tabs-list:bg-transparent s:group-data-[variant=line]/tabs-list:data-active:bg-transparent s:dark:group-data-[variant=line]/tabs-list:data-active:border-transparent s:dark:group-data-[variant=line]/tabs-list:data-active:bg-transparent",
        "s:data-active:bg-background s:data-active:text-foreground s:dark:data-active:border-input s:dark:data-active:bg-input/30 s:dark:data-active:text-foreground",
        "s:after:absolute s:after:bg-foreground s:after:opacity-0 s:after:transition-opacity s:group-data-horizontal/tabs:after:inset-x-0 s:group-data-horizontal/tabs:after:bottom-[-5px] s:group-data-horizontal/tabs:after:h-0.5 s:group-data-vertical/tabs:after:inset-y-0 s:group-data-vertical/tabs:after:-right-1 s:group-data-vertical/tabs:after:w-0.5 s:group-data-[variant=line]/tabs-list:data-active:after:opacity-100",
        className
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      className={cn("s:flex-1 s:text-sm s:outline-none", className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
