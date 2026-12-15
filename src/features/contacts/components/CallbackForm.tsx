import { useId } from "react";
import { Controller } from "react-hook-form";
import { PrivacyDocumentLink } from "@/features/privacy/components/PrivacyDocumentLink";
import { Button } from "@/shared/ui/Button";
import { Checkbox } from "@/shared/ui/Checkbox";
import { Field, FieldContent, FieldError, FieldLabel } from "@/shared/ui/Field";
import { Input } from "@/shared/ui/Input";
import { SelectField } from "@/shared/ui/SelectField";
import { Textarea } from "@/shared/ui/Textarea";
import { useCallbackSubmission } from "../hooks/useCallbackSubmission";
import type { CallbackFormProps } from "../types/callbackForm";

const consentLabelClass = "inline cursor-pointer text-desktop-body-extra-small text-inherit";

function CallbackForm(props: CallbackFormProps) {
  const { propertyTypes, submitUrl, available, privacy } = props;
  const id = useId();
  const { control, register, errors, isSubmitting, onSubmit } = useCallbackSubmission(props);
  const unavailableId = `${id}-unavailable`;
  const nameErrorId = `${id}-name-error`;
  const phoneErrorId = `${id}-phone-error`;
  const messageErrorId = `${id}-message-error`;
  const consentId = `${id}-consent`;
  const consentLabelId = `${consentId}-label`;
  const consentErrorId = `${id}-consent-error`;

  return (
    <form
      data-callback-form
      method="post"
      action={submitUrl}
      noValidate
      onSubmit={onSubmit}
      aria-label="Заявка на замер и расчет сметы"
      aria-describedby={available ? undefined : unavailableId}
      className="grid min-w-0 gap-16px bg-background-base text-text-primary"
    >
      {!available && (
        <p id={unavailableId} className="text-desktop-body-medium text-text-secondary">
          Отправка через сайт пока недоступна. Позвоните нам или напишите в Telegram.
        </p>
      )}
      <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-16px">
        <Field data-invalid={Boolean(errors.name) || undefined}>
          <FieldLabel htmlFor={`${id}-name`}>
            ИМЯ <span className="text-text-accent" aria-hidden="true">*</span>
          </FieldLabel>
          <Input
            {...register("name")}
            id={`${id}-name`}
            placeholder="Константин"
            autoComplete="name"
            disabled={!available}
            required
            aria-invalid={Boolean(errors.name) || undefined}
            aria-describedby={errors.name ? nameErrorId : undefined}
          />
          <FieldError id={nameErrorId} errors={[errors.name]} />
        </Field>

        <Field data-invalid={Boolean(errors.phone) || undefined}>
          <FieldLabel htmlFor={`${id}-phone`}>
            НОМЕР ТЕЛЕФОНА <span className="text-text-accent" aria-hidden="true">*</span>
          </FieldLabel>
          <Input
            {...register("phone")}
            id={`${id}-phone`}
            type="tel"
            placeholder="+7 (___) ___-__-__"
            autoComplete="tel"
            disabled={!available}
            required
            aria-invalid={Boolean(errors.phone) || undefined}
            aria-describedby={errors.phone ? phoneErrorId : undefined}
          />
          <FieldError id={phoneErrorId} errors={[errors.phone]} />
        </Field>
      </div>

      {propertyTypes.length > 0 && (
        <Controller
          control={control}
          name="property"
          render={({ field, fieldState }) => (
            <SelectField
              id={`${id}-property`}
              label="ТИП ОБЪЕКТА"
              options={propertyTypes}
              placeholder="Выберите тип объекта"
              disabled={!available}
              required
              name={field.name}
              value={field.value ?? ""}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              triggerRef={field.ref}
              error={fieldState.error?.message}
            />
          )}
        />
      )}

      <Field data-invalid={Boolean(errors.message) || undefined}>
        <FieldLabel htmlFor={`${id}-message`}>
          ВАШЕ СООБЩЕНИЕ <span className="text-text-accent" aria-hidden="true">*</span>
        </FieldLabel>
        <Textarea
          {...register("message")}
          id={`${id}-message`}
          placeholder="Укажите адрес, площадь или пожелания к ремонту"
          disabled={!available}
          required
          aria-invalid={Boolean(errors.message) || undefined}
          aria-describedby={errors.message ? messageErrorId : undefined}
        />
        <FieldError id={messageErrorId} errors={[errors.message]} />
      </Field>

      <Controller
        control={control}
        name="consent"
        render={({ field, fieldState }) => (
          <Field
            orientation="horizontal"
            data-invalid={fieldState.invalid || undefined}
            className="min-h-ui-checkbox-row"
          >
            <Checkbox
              id={consentId}
              name={field.name}
              ref={field.ref}
              checked={field.value}
              onCheckedChange={(checked) => field.onChange(checked === true)}
              onBlur={field.onBlur}
              disabled={!available}
              required
              aria-invalid={fieldState.invalid}
              aria-labelledby={consentLabelId}
              aria-describedby={fieldState.invalid ? consentErrorId : undefined}
            />
            <FieldContent>
              <p id={consentLabelId} className="text-desktop-body-extra-small text-text-tertiary group-data-[invalid=true]/field:text-error">
                <FieldLabel htmlFor={consentId} className={consentLabelClass}>Даю</FieldLabel>{" "}
                <PrivacyDocumentLink
                  kind="consent"
                  operator={privacy.operator}
                  href={`${privacy.rootHref}consent/`}
                  label="согласие на обработку персональных данных"
                />{" "}
                <FieldLabel htmlFor={consentId} className={consentLabelClass}>
                  для ответа на заявку. <span aria-hidden="true">*</span>
                </FieldLabel>
              </p>
              <FieldError id={consentErrorId} errors={[fieldState.error]} />
            </FieldContent>
          </Field>
        )}
      />

      <Button
        type="submit"
        disabled={!available || isSubmitting}
        leftIcon="send"
        rightIcon={false}
        className="h-auto min-h-ui-button-large w-full px-16px text-center whitespace-normal"
      >
        {isSubmitting ? "ОТПРАВЛЯЕМ ЗАЯВКУ…" : "ОБСУДИТЬ ПОХОЖИЙ ПРОЕКТ"}
      </Button>
      <PrivacyDocumentLink
        kind="policy"
        operator={privacy.operator}
        href={`${privacy.rootHref}policy/`}
        className="justify-self-start text-desktop-body-extra-small text-text-tertiary"
      />
    </form>
  );
}

export { CallbackForm };
