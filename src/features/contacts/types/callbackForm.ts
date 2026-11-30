export interface CallbackFormProps {
  propertyTypes: readonly { value: string; label: string }[];
  submitUrl: string;
  available: boolean;
}

export interface CallbackDialogData {
  contact: {
    phone: string;
    phoneHref: string;
    telegramUrl: string;
  };
  form: CallbackFormProps;
}

export type CallbackResult =
  | { ok: true }
  | { ok: false; code: "invalid" | "property_unavailable" | "unavailable" };
