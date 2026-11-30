import { baseHref } from "@/shared/lib/BasePath";
import { env } from "@/shared/lib/env";
import type { CallbackFormProps } from "../types/callbackForm";
import { getPropertyTypes } from "./getPropertyTypes";

const forms = new WeakMap<App.Locals, Promise<CallbackFormProps>>();

async function loadCallbackFormProps(): Promise<CallbackFormProps> {
  return {
    propertyTypes: await getPropertyTypes(),
    submitUrl: `${baseHref}api/callback-requests`,
    available: Boolean(env.DIRECTUS_URL),
  };
}

export function getCallbackFormProps(locals: App.Locals) {
  const form = forms.get(locals) ?? loadCallbackFormProps();
  forms.set(locals, form);
  return form;
}
