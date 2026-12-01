import { cn } from "../lib/utils";
import { useUiText } from "../i18n/ui-text";

interface OpenCodeLogoIconProps {
  className?: string;
}

export function OpenCodeLogoIcon({ className }: OpenCodeLogoIconProps) {
  const tx = useUiText();
  return (
    <>
      <img
        src="/brands/opencode-logo-light-square.svg"
        alt={tx("OpenCode")}
        className={cn("dark:hidden", className)}
      />
      <img
        src="/brands/opencode-logo-dark-square.svg"
        alt={tx("OpenCode")}
        className={cn("hidden dark:block", className)}
      />
    </>
  );
}
