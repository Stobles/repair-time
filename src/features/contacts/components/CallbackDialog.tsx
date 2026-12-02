import { MessageSquareText } from "lucide-react";
import { lazy, Suspense, type ReactElement } from "react";
import { DialogWithTrigger } from "@/shared/ui/Dialog";
import type { CallbackDialogData } from "../types/callbackForm";

function CallbackFormUnavailable() {
  return (
    <p role="alert" className="text-tablet-body-small text-text-secondary">
      Форма не загрузилась. Позвоните нам или напишите в Telegram.
    </p>
  );
}

const CallbackForm = lazy(() => import("./CallbackForm").then(
  ({ CallbackForm }) => ({ default: CallbackForm }),
  () => ({ default: CallbackFormUnavailable }),
));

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
        <Suspense fallback={<p role="status" className="text-tablet-body-small text-text-secondary">Загружаем форму…</p>}>
          <CallbackForm {...form} />
        </Suspense>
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
