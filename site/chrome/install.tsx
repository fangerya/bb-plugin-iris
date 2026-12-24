// The install command as a button that copies itself.
import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { INSTALL, copyInstall } from "../share";

export function InstallCommand({ size }: { size?: "lg" }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <button type="button" className={size === "lg" ? "cmd cmd-lg" : "cmd"} onClick={() => void copyInstall().then((ok) => setCopied(ok))} aria-label={`Copy the install command: ${INSTALL}`}>
      <span className="cmd-prompt" aria-hidden="true">
        $
      </span>
      <code>{INSTALL}</code>
      <span className="cmd-copy" aria-hidden="true">
        {copied ? <Check size={14} /> : <Copy size={14} />}
      </span>
    </button>
  );
}
