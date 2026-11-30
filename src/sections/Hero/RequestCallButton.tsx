import { CallbackDialog, type CallbackDialogData } from "@/features/contacts";
import { Button } from "@/shared/ui/Button";

export function RequestCallButton({ contact, form }: CallbackDialogData) {
  return (
    <CallbackDialog contact={contact} form={form}>
      <Button
        size="large"
        leftIcon="phone"
        className="min-h-13 w-full gap-8px px-5 py-16px text-center font-manrope text-sm/5 font-bold whitespace-normal shadow-md max-sm:rounded-md max-sm:tracking-[0.01em] max-l:h-auto! sm:max-l:min-h-12 sm:max-l:w-auto sm:max-l:rounded-lg sm:max-l:px-24px sm:max-l:py-3.5 sm:max-l:shadow-background-accent/20 sm:max-l:[&>span]:size-4 l:h-ui-button-large l:min-h-ui-button-large l:w-fit l:max-w-full l:rounded-ui-control l:gap-ui-inset l:text-button-large l:shadow-none l:max-[1080px]:px-16px min-[1080px]:max-[1281px]:min-h-14 min-[1080px]:max-[1281px]:px-32px min-[1281px]:px-ui-wide-inset"
      >
        ЗАКАЗАТЬ ЗВОНОК
      </Button>
    </CallbackDialog>
  );
}
