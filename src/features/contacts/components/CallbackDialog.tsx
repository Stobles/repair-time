import { MessageSquareText } from "lucide-react";
import type { ReactElement } from "react";
import { DialogWithTrigger } from "@/shared/ui/Dialog";
import type { CallbackDialogData } from "../types/callbackForm";
import { CallbackForm } from "./CallbackForm";

interface CallbackDialogProps extends CallbackDialogData {
  title?: string;
  description?: string;
  children: ReactElement;
}

export function CallbackDialog({
  title = "Заказать обратный звонок",
  description = "Укажите номер телефона и расскажите, какой ремонт планируете.",
  contact,
  form,
  children,
}: CallbackDialogProps) {
  return (
    <DialogWithTrigger title={title} description={description} content={
      <>
        <CallbackForm {...form} />
        <div className="flex flex-wrap items-center justify-between gap-8px border-t border-border-default pt-16px">
          <a href={contact.telegramUrl} target="_blank" rel="noopener" className="ui-focus flex items-center gap-8px rounded-sm text-desktop-title-extra-small text-functional-telegram hover:underline">
            <MessageSquareText aria-hidden="true" className="size-3 shrink-0" />
            Написать в Telegram
          </a>
          <a href={contact.phoneHref} className="ui-focus rounded-sm text-desktop-title-small text-text-primary hover:text-text-accent-dark">
            {contact.phone}
          </a>
        </div>
      </>
    }>
      {children}
    </DialogWithTrigger>
  );
}
