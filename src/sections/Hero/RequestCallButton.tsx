import { CallbackDialog, type CallbackDialogData } from "@/features/contacts";
import { Button } from "@/shared/ui/Button";

export function RequestCallButton({ contact, form }: CallbackDialogData) {
  return (
    <CallbackDialog contact={contact} form={form}>
      <Button
        size="large"
        leftIcon="phone"
        className="min-h-13 w-full gap-8px px-5 py-16px text-center font-manrope text-sm/5 font-bold whitespace-normal shadow-md max-sm:rounded-md max-sm:tracking-[0.01em] max-sm:h-auto! hero-tablet:h-auto! hero-tablet:min-h-12 hero-tablet:w-auto hero-tablet:rounded-lg hero-tablet:px-24px hero-tablet:py-3.5 hero-tablet:shadow-background-accent/20 hero-tablet:[&>span]:size-4 hero-desktop:h-ui-button-large hero-desktop:w-fit hero-desktop:max-w-full hero-desktop:rounded-ui-control hero-desktop:gap-ui-inset hero-desktop:text-button-large hero-desktop:shadow-none hero-desktop:max-[1080px]:min-h-ui-button-large hero-desktop:max-[1080px]:px-16px min-[1080px]:max-[1281px]:min-h-14 min-[1080px]:max-[1281px]:px-32px min-[1281px]:min-h-ui-button-large min-[1281px]:px-ui-wide-inset"
      >
        {form ? "ЗАКАЗАТЬ ЗВОНОК" : "СВЯЗАТЬСЯ С НАМИ"}
      </Button>
    </CallbackDialog>
  );
}
