import { ChevronRight, Menu } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CallbackDialog, type CallbackDialogData } from "@/features/contacts";
import { Button } from "@/shared/ui/Button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/shared/ui/Sheet";

interface HeaderLink {
  id: string;
  label: string;
}

interface HeaderActionsProps {
  form: CallbackDialogData["form"];
  links: readonly HeaderLink[];
  phone: string;
  phoneHref: string;
  telegramUrl: string;
  schedule: string;
  license: string;
}

function HeaderActions({
  form,
  links,
  phone,
  phoneHref,
  telegramUrl,
  schedule,
  license,
}: HeaderActionsProps) {
  const firstLink = useRef<HTMLAnchorElement>(null);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const desktopCallbackTrigger = useRef<HTMLButtonElement>(null);
  const followingSectionLink = useRef(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const contact = { phone, phoneHref, telegramUrl };

  useEffect(() => {
    const trigger = menuTrigger.current;
    if (!menuOpen || !trigger) return;

    // The trigger is hidden by the header's desktop breakpoint.
    const observer = new ResizeObserver(() => {
      if (trigger.getClientRects().length === 0) setMenuOpen(false);
    });
    observer.observe(trigger);
    return () => observer.disconnect();
  }, [menuOpen]);

  const menu = (
    <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
      <SheetTrigger
        ref={menuTrigger}
        aria-label="Меню"
        className="ui-focus grid size-11 shrink-0 cursor-pointer place-items-center rounded-md border border-border-default text-background-inverse l:hidden"
      >
        <Menu aria-hidden="true" className="size-5" />
      </SheetTrigger>
      <SheetContent
        side="top"
        closeLabel="Закрыть меню"
        overlayClassName="z-40"
        className="z-40 max-h-dvh bg-background-subtle pt-14 shadow-xs"
        onOpenAutoFocus={(event) => {
          if (!firstLink.current) return;
          event.preventDefault();
          firstLink.current.focus();
        }}
        onCloseAutoFocus={(event) => {
          if (followingSectionLink.current) {
            followingSectionLink.current = false;
            event.preventDefault();
          } else if (menuTrigger.current?.getClientRects().length === 0) {
            event.preventDefault();
            desktopCallbackTrigger.current?.focus({ preventScroll: true });
          }
        }}
      >
        <SheetTitle className="sr-only">Меню</SheetTitle>
        <SheetDescription className="sr-only">Разделы сайта и контакты компании</SheetDescription>
        <div className="min-h-0 overflow-y-auto overscroll-contain">
          <div className="mx-auto max-w-content-tablet px-gutter-mobile sm:px-gutter-tablet">
            {links.length > 0 && (
              <nav aria-label="Разделы сайта">
                <ul className="pt-8px">
                  {links.map(({ id, label }, index) => (
                    <li key={id} className="border-b border-border-default">
                      <SheetClose asChild>
                        <a
                          ref={index === 0 ? firstLink : undefined}
                          href={`#${id}`}
                          onClick={(event) => {
                            followingSectionLink.current = !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
                          }}
                          className="ui-focus flex min-h-48px items-center justify-between gap-8px rounded-sm py-12px text-tablet-title-large text-text-primary hover:text-text-accent-dark"
                        >
                          {label}
                          <ChevronRight
                            aria-hidden="true"
                            className="size-3 shrink-0 text-text-tertiary"
                          />
                        </a>
                      </SheetClose>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
            <div className="grid gap-16px pt-32px pb-24px">
              <CallbackDialog contact={contact} form={form}>
                <Button size="medium" rightIcon className="min-h-48px w-full">
                  Рассчитать стоимость
                </Button>
              </CallbackDialog>
              <div className="grid justify-items-center gap-4px">
                <a
                  href={phoneHref}
                  className="ui-focus rounded-sm text-mobile-h3 text-text-primary hover:text-text-accent-dark"
                >
                  {phone}
                </a>
                <p className="text-tablet-caption-semi-bold text-text-tertiary">
                  {schedule}
                </p>
                <p className="text-desktop-caption-medium text-text-tertiary sm:hidden">
                  {license}
                </p>
              </div>
              <Button
                href={telegramUrl}
                target="_blank"
                rel="noopener"
                size="medium"
                variant="outline"
                leftIcon="send"
                rightIcon={false}
              >
                Написать в Telegram
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );

  return (
    <>
      <CallbackDialog contact={contact} form={form}>
        <Button
          ref={desktopCallbackTrigger}
          size="small"
          leftIcon="calculator"
          className="hidden sm:inline-flex sm:max-xl:min-h-9 sm:max-xl:rounded-md sm:max-xl:px-[14px] sm:max-xl:text-button-medium sm:max-xl:leading-4"
        >
          ОБРАТНЫЙ ЗВОНОК
        </Button>
      </CallbackDialog>
      {menu}
    </>
  );
}

export { HeaderActions, type HeaderLink };
