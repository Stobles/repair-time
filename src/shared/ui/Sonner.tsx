import { CircleCheck, Info, LoaderCircle, OctagonX, TriangleAlert } from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import { cn } from "@/shared/lib/utils/cn";

export function Toaster({ className, ...props }: ToasterProps) {
  return (
    <Sonner
      theme="light"
      richColors
      duration={5000}
      containerAriaLabel="Уведомления"
      className={cn(
        "toaster group font-manrope! [--normal-bg:var(--color-background-base)]! [--normal-text:var(--color-text-primary)]! [--normal-border:var(--color-border-default)]!",
        "[--success-bg:var(--color-background-success)]! [--success-text:var(--color-text-success)]! [--success-border:var(--color-border-success)]!",
        "[--error-bg:var(--color-background-accent-subtle)]! [--error-text:var(--color-error)]! [--error-border:var(--color-border-accent-subtle)]!",
        className,
      )}
      icons={{
        success: <CircleCheck aria-hidden="true" className="size-4" />,
        error: <OctagonX aria-hidden="true" className="size-4" />,
        info: <Info aria-hidden="true" className="size-4" />,
        warning: <TriangleAlert aria-hidden="true" className="size-4" />,
        loading: <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />,
      }}
      toastOptions={{
        classNames: {
          toast: "cn-toast gap-8px! rounded-xl! shadow-lg!",
          title: "text-tablet-title-medium!",
        },
      }}
      {...props}
    />
  );
}
