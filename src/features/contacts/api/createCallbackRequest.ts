import { createItem, readItems } from "@directus/sdk";
import { callbackDirectus, directus } from "@/shared/lib/directus/Directus";
import type { CallbackFormValues } from "../model/CallbackFormSchema";
import { activePropertyTypeFilter, unspecifiedPropertyTypeId } from "../model/propertyTypes";

export async function createCallbackRequest({ name, phone, property, message }: CallbackFormValues) {
  if (!directus || !callbackDirectus) return "unavailable";

  const [activeType] = await directus.request(readItems("property_types", {
    fields: ["id"],
    filter: property
      ? { _and: [activePropertyTypeFilter, { id: { _eq: property } }] }
      : activePropertyTypeFilter,
    limit: 1,
  }));
  if (property ? !activeType : activeType) return "property_unavailable";

  await callbackDirectus.request(createItem("callback_requests", {
    name,
    phone,
    property: activeType?.id ?? unspecifiedPropertyTypeId,
    message,
  }));
  return "created";
}
