import type { PrivacyOperator } from "@/features/privacy/model/privacyDocuments";

export interface CallbackFormProps {
  propertyTypes: readonly { value: string; label: string }[];
  submitUrl: string;
  available: boolean;
  privacy: { operator: PrivacyOperator; rootHref: string };
}

export interface CallbackDialogData {
  contact: {
    phone: string;
    phoneHref: string;
    telegramUrl: string;
  };
  form: CallbackFormProps | undefined;
}

export type CallbackResult =
  | { ok: true }
  | { ok: false; code: "invalid" | "property_unavailable" | "unavailable" };
