import { CallbackDialog, type CallbackDialogData } from "@/features/contacts";
import { Button } from "@/shared/ui/Button";

export function DiscussWithEngineerButton({ contact, form }: CallbackDialogData) {
  return (
    <CallbackDialog title="Обсудить задачу с инженером" contact={contact} form={form}>
      <Button size="medium" rightIcon="arrow-right" className="[&_svg]:scale-150">
        ОБСУДИТЬ ЗАДАЧУ С ИНЖЕНЕРОМ
      </Button>
    </CallbackDialog>
  );
}
