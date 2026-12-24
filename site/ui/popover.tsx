// Popover (shadcn, on Base UI), drawn in the site's identity: the look lives in site/styles/ui.css.
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { cn } from "@/site/lib/utils";

function Popover(props: PopoverPrimitive.Root.Props) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />;
}

function PopoverTrigger(props: PopoverPrimitive.Trigger.Props) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

function PopoverContent({ className, align = "start", alignOffset = 0, side = "bottom", sideOffset = 6, ...props }: PopoverPrimitive.Popup.Props & Pick<PopoverPrimitive.Positioner.Props, "align" | "alignOffset" | "side" | "sideOffset">) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner align={align} alignOffset={alignOffset} side={side} sideOffset={sideOffset} className="ui-positioner">
        <PopoverPrimitive.Popup data-slot="popover-content" className={cn("ui-popup", className)} {...props} />
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  );
}

function PopoverTitle({ className, ...props }: PopoverPrimitive.Title.Props) {
  return <PopoverPrimitive.Title data-slot="popover-title" className={cn("sr", className)} {...props} />;
}

export { Popover, PopoverContent, PopoverTitle, PopoverTrigger };
