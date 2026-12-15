import { ChevronRight, Menu } from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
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
  const desktopContactLink = useRef<HTMLAnchorElement>(null);
  const sectionLinkTarget = useRef<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const contact = { phone, phoneHref, telegramUrl };

  useEffect(() => {
    const trigger = menuTrigger.current;
    if (!menuOpen || !trigger) return;

    const observer = new ResizeObserver(() => {
      if (trigger.getClientRects().length === 0) setMenuOpen(false);
    });
    observer.observe(trigger);
    return () => observer.disconnect();
  }, [menuOpen]);

  function markSectionLink(event: MouseEvent<HTMLAnchorElement>, id: string) {
    const followsLink = !event.defaultPrevented && event.button === 0 &&
      !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
    sectionLinkTarget.current = followsLink ? id : null;
    return followsLink;
  }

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
          event.preventDefault();
          if (sectionLinkTarget.current) {
            const target = document.getElementById(sectionLinkTarget.current);
            sectionLinkTarget.current = null;
            target?.focus({ preventScroll: true });
            return;
          }

          const trigger = menuTrigger.current;
          const focusTarget = trigger?.getClientRects().length
            ? trigger
            : desktopCallbackTrigger.current ?? desktopContactLink.current;
          focusTarget?.focus({ preventScroll: true });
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
                          onClick={(event) => { markSectionLink(event, id); }}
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
              <CallbackDialog
                contact={contact}
                form={form}
                onFormLinkClick={(event) => {
                  if (markSectionLink(event, "contacts")) setMenuOpen(false);
                }}
              >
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
      <CallbackDialog contact={contact} form={form} formLinkRef={desktopContactLink}>
        <Button
          ref={desktopCallbackTrigger}
          size="small"
          leftIcon="calculator"
          className="hidden l:inline-flex l:max-xl:min-h-9 l:max-xl:rounded-md l:max-xl:px-[14px] l:max-xl:text-button-medium l:max-xl:leading-4"
        >
          {form ? "ОБРАТНЫЙ ЗВОНОК" : "КОНТАКТЫ"}
        </Button>
      </CallbackDialog>
      {menu}
    </>
  );
}

export { HeaderActions, type HeaderLink };
