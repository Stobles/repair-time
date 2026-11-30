import type { ReactNode } from "react";
import { Button } from "@/shared/ui/Button";
import { DialogWithTrigger } from "@/shared/ui/Dialog";

export function DialogExample({ children }: { children: ReactNode }) {
  return (
    <DialogWithTrigger
      title="Заявка на замер"
      description="Демонстрация диалога с полем и выпадающим списком."
      content={children}
    >
      <Button size="large" leftIcon="calculator">Открыть заявку на замер</Button>
    </DialogWithTrigger>
  );
}
