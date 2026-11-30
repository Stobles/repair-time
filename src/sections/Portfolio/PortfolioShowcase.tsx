import { CallbackDialog, type CallbackDialogData } from "@/features/contacts";
import { ProjectShowcase } from "@/features/portfolio";
import type { ComponentProps } from "react";
import { Button } from "@/shared/ui/Button";

interface PortfolioShowcaseProps extends CallbackDialogData {
  projects: ComponentProps<typeof ProjectShowcase>["projects"];
}

export function PortfolioShowcase({ projects, contact, form }: PortfolioShowcaseProps) {
  return (
    <ProjectShowcase projects={projects} action={
      <CallbackDialog title="Обсудить похожий проект" contact={contact} form={form}>
        <Button
          size="large"
          leftIcon="phone"
          className="h-auto min-h-12 w-full px-12px py-12px text-center whitespace-normal l:min-h-ui-button-large"
        >
          ОБСУДИТЬ ПОХОЖИЙ ПРОЕКТ
        </Button>
      </CallbackDialog>
    } />
  );
}
