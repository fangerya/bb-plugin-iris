// Command (shadcn, on cmdk), drawn in the site's identity: the look lives in site/styles/ui.css.
import { Command as CommandPrimitive } from "cmdk";
import { SearchIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/site/lib/utils";

/**
 * Ranks an item for what was typed: its name first (from the start, then anywhere), then the other
 * words it answers to. cmdk's own filter matches letters scattered through a word, which fills a
 * list of component names with noise.
 */
function rank(value: string, search: string, keywords: string[] = []): number {
  const q = search.trim().toLowerCase();
  if (!q) return 1;
  const name = value.toLowerCase();
  if (name.startsWith(q)) return 1;
  if (name.includes(q)) return 0.8;
  const words = keywords.map((k) => k.toLowerCase());
  if (words.some((w) => w.startsWith(q))) return 0.6;
  if (words.some((w) => w.includes(q))) return 0.5;
  const parts = q.split(/\s+/);
  return parts.length > 1 && parts.every((part) => name.includes(part) || words.some((w) => w.includes(part))) ? 0.4 : 0;
}

function Command({ className, ...props }: ComponentProps<typeof CommandPrimitive>) {
  return <CommandPrimitive data-slot="command" filter={rank} className={cn("ui-command", className)} {...props} />;
}

function CommandInput({ className, end, ...props }: ComponentProps<typeof CommandPrimitive.Input> & { end?: ReactNode }) {
  return (
    <div data-slot="command-input-wrapper" className="ui-command-input">
      <SearchIcon aria-hidden="true" />
      <CommandPrimitive.Input data-slot="command-input" className={className} {...props} />
      {end}
    </div>
  );
}

function CommandList({ className, ...props }: ComponentProps<typeof CommandPrimitive.List>) {
  return <CommandPrimitive.List data-slot="command-list" className={cn("ui-command-list", className)} {...props} />;
}

function CommandEmpty({ className, ...props }: ComponentProps<typeof CommandPrimitive.Empty>) {
  return <CommandPrimitive.Empty data-slot="command-empty" className={cn("ui-command-empty", className)} {...props} />;
}

function CommandGroup({ className, ...props }: ComponentProps<typeof CommandPrimitive.Group>) {
  return <CommandPrimitive.Group data-slot="command-group" className={cn("ui-command-group", className)} {...props} />;
}

function CommandItem({ className, ...props }: ComponentProps<typeof CommandPrimitive.Item>) {
  return <CommandPrimitive.Item data-slot="command-item" className={cn("ui-command-item", className)} {...props} />;
}

function CommandShortcut({ className, ...props }: ComponentProps<"span">) {
  return <span data-slot="command-shortcut" className={cn("ui-command-shortcut", className)} {...props} />;
}

export { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandShortcut };
