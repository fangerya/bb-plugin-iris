// Toggle group (shadcn, on Base UI) as the site's segmented control: the look lives in site/styles/ui.css.
import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group";
import { cn } from "@/site/lib/utils";

function ToggleGroup({ className, ...props }: ToggleGroupPrimitive.Props) {
  return <ToggleGroupPrimitive data-slot="toggle-group" className={cn("ui-seg", className)} {...props} />;
}

function ToggleGroupItem({ className, ...props }: TogglePrimitive.Props) {
  return <TogglePrimitive data-slot="toggle-group-item" className={cn("ui-seg-item", className)} {...props} />;
}

export { ToggleGroup, ToggleGroupItem };
