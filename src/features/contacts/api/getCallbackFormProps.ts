import { getCompanyDetails } from "@/features/company-details/server";
import { baseHref } from "@/shared/lib/BasePath";
import { env } from "@/shared/lib/env";
import { callbackRequestsEnabled } from "../model/callbackRequestsEnabled";
import type { CallbackFormProps } from "../types/callbackForm";
import { getPropertyTypes } from "./getPropertyTypes";

const forms = new WeakMap<App.Locals, Promise<CallbackFormProps>>();

async function loadCallbackFormProps(locals: App.Locals): Promise<CallbackFormProps> {
  const [propertyTypes, { privacyOperator }] = await Promise.all([
    getPropertyTypes(),
    getCompanyDetails(locals),
  ]);
  return {
    propertyTypes,
    submitUrl: `${baseHref}api/callback-requests`,
    available: Boolean(env.DIRECTUS_URL),
    privacy: { operator: privacyOperator, rootHref: `${baseHref}privacy/` },
  };
}

export function getCallbackFormProps(locals: App.Locals) {
  if (!callbackRequestsEnabled) return;

  const form = forms.get(locals) ?? loadCallbackFormProps(locals);
  forms.set(locals, form);
  return form;
}
