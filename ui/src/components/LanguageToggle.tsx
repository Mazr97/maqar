import { Languages } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useLanguage } from "../context/LanguageContext";
import { useUiText } from "../i18n/ui-text";

type LanguageToggleVariant = "icon" | "menu-action" | "compact-menu-action";

interface LanguageToggleProps {
  className?: string;
  /** Same variants as `ThemeToggle` so both controls sit side by side. */
  variant?: LanguageToggleVariant;
  /** Called after the language changes, e.g. to dismiss a popover menu. */
  onAfterToggle?: () => void;
}

/**
 * Paperclip AR: switches the interface copy between English and Arabic.
 * Rendered next to `ThemeToggle` wherever that control appears.
 */
export function LanguageToggle({ className, variant = "icon", onAfterToggle }: LanguageToggleProps) {
  const { language, toggleLanguage } = useLanguage();
  const tx = useUiText();
  const label = language === "ar" ? tx("Switch to English") : tx("Switch to Arabic");
  const description = tx("Change the app language.");

  function handleClick() {
    toggleLanguage();
    onAfterToggle?.();
  }

  if (variant === "compact-menu-action") {
    return (
      <button
        type="button"
        className={cn(
          "flex h-(--profile-popover-row-height) w-full items-center gap-(--profile-popover-row-gap) rounded-lg px-2.5 text-start text-(length:--text-compact) font-medium leading-(--profile-popover-label-line-height) text-foreground transition-colors hover:bg-accent",
          className,
        )}
        onClick={handleClick}
        aria-label={label}
      >
        <span className="flex size-5 shrink-0 items-center justify-center text-muted-foreground">
          <Languages className="size-4" />
        </span>
        <span className="min-w-0 flex-1 truncate">{label}</span>
      </button>
    );
  }

  if (variant === "menu-action") {
    return (
      <button
        type="button"
        className={cn(
          "flex w-full items-start gap-3 rounded-xl px-3 py-3 text-start transition-colors hover:bg-accent/60",
          className,
        )}
        onClick={handleClick}
        aria-label={label}
      >
        <span className="mt-0.5 rounded-lg border border-border bg-background/70 p-2 text-muted-foreground">
          <Languages className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-foreground">{label}</span>
          <span className="block text-xs text-muted-foreground">{description}</span>
        </span>
      </button>
    );
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      onClick={handleClick}
      aria-label={label}
      title={label}
      className={cn("text-muted-foreground", className)}
    >
      <Languages />
    </Button>
  );
}
