import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useState, type ComponentProps } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { callbackFormSchema, type CallbackFormValues } from "../model/CallbackFormSchema";
import type { CallbackFormProps, CallbackResult } from "../types/callbackForm";

const failedMessage = "Не удалось отправить заявку. Попробуйте ещё раз или свяжитесь с нами напрямую.";
const unavailablePropertyMessage = "Этот тип объекта больше недоступен. Выберите другой.";
const errorToastOptions = { duration: 7000 };

export function useCallbackSubmission({ propertyTypes, submitUrl, available }: CallbackFormProps) {
  const pending = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { control, register, handleSubmit, reset, setError, setFocus, formState: { errors } } = useForm<CallbackFormValues>({
    resolver: zodResolver(callbackFormSchema),
    defaultValues: {
      name: "",
      phone: "",
      property: propertyTypes[0]?.value,
      message: "",
      consent: false,
    },
  });

  const submit = handleSubmit(async (values) => {
    if (pending.current) return;

    pending.current = true;
    setIsSubmitting(true);
    try {
      const { property, consent, ...fields } = values;
      const body = new URLSearchParams({ ...fields, consent: String(consent) });
      if (property) body.set("property", property);

      const response = await fetch(submitUrl, {
        method: "POST",
        headers: { Accept: "application/json" },
        body,
      });
      const result: CallbackResult = await response.json();
      if (response.ok && result.ok) {
        reset();
        toast.success("Заявка отправлена. Мы свяжемся с вами.");
        return;
      }

      if (!result.ok && result.code === "property_unavailable") {
        if (propertyTypes.length > 0) {
          setError("property", { type: "server", message: unavailablePropertyMessage });
          setFocus("property");
          toast.error(unavailablePropertyMessage, errorToastOptions);
        } else {
          toast.error("Обновите страницу и выберите тип объекта.", errorToastOptions);
        }
        return;
      }
      toast.error(failedMessage, errorToastOptions);
    } catch {
      toast.error(failedMessage, errorToastOptions);
    } finally {
      pending.current = false;
      setIsSubmitting(false);
    }
  });

  const onSubmit: ComponentProps<"form">["onSubmit"] = available ? submit : (event) => event.preventDefault();
  return { control, register, errors, isSubmitting, onSubmit };
}
