import { useRef, useState, type MouseEvent } from "react";
import { cn } from "@/shared/lib/utils/cn";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/shared/ui/Dialog";
import { privacyDocuments, type PrivacyDocumentKind, type PrivacyOperator } from "../model/privacyDocuments";
import { PrivacyDocumentContent } from "./PrivacyDocumentContent";

interface Props {
  kind: PrivacyDocumentKind;
  operator: PrivacyOperator;
  href: string;
  className?: string;
  label?: string;
}

export function PrivacyDocumentLink({ kind, operator, href, className, label }: Props) {
  const { title, description } = privacyDocuments[kind];
  const [open, setOpen] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  function openDocument(event: MouseEvent<HTMLAnchorElement>) {
    // Let modified clicks use the standalone document URL.
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    setOpen(true);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setOpen(false);
      }}
    >
      <DialogTrigger asChild type={undefined}>
        <a
          href={href}
          onClick={openDocument}
          className={cn("ui-focus rounded-sm underline underline-offset-2 hover:text-text-accent-dark", className)}
        >
          {label ?? title}
        </a>
      </DialogTrigger>
      <DialogContent
        onOpenAutoFocus={(event) => {
          if (!heading.current) return;
          event.preventDefault();
          heading.current.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle ref={heading} tabIndex={-1} className="outline-none">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <PrivacyDocumentContent kind={kind} operator={operator} />
      </DialogContent>
    </Dialog>
  );
}
