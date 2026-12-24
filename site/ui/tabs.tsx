// Tabs (shadcn, on Base UI), drawn in the site's identity: the look lives in site/styles/ui.css.
import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import { cn } from "@/site/lib/utils";

function Tabs({ className, ...props }: TabsPrimitive.Root.Props) {
  return <TabsPrimitive.Root data-slot="tabs" className={cn("ui-tabs", className)} {...props} />;
}

function TabsList({ className, ...props }: TabsPrimitive.List.Props) {
  // Arrow keys switch the tab as they move, so one key press shows the other view.
  return <TabsPrimitive.List data-slot="tabs-list" activateOnFocus className={cn("ui-tabs-list", className)} {...props} />;
}

function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return <TabsPrimitive.Tab data-slot="tabs-trigger" className={cn("ui-tab", className)} {...props} />;
}

function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  return <TabsPrimitive.Panel data-slot="tabs-content" className={cn("ui-tabs-panel", className)} {...props} />;
}

export { Tabs, TabsContent, TabsList, TabsTrigger };
