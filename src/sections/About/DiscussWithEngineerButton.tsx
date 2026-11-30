import { CallbackDialog, type CallbackDialogData } from "@/features/contacts";
import { Button } from "@/shared/ui/Button";

export function DiscussWithEngineerButton({ contact, form, label }: CallbackDialogData & { label: string }) {
  return (
    <CallbackDialog title={label} contact={contact} form={form}>
      <Button size="medium" rightIcon="arrow-right" className="uppercase [&_svg]:scale-150">
        {label}
      </Button>
    </CallbackDialog>
  );
}
