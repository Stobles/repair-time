import { isDeepStrictEqual } from "node:util";
import { createField, readFieldsByCollection } from "@directus/sdk";
import { ensurePolicy, grantUserPolicy } from "./directusAccess.mjs";
import { translations, withContentAdmin } from "./directusContent.mjs";

const collection = "hero_slides";
const group = "image_settings";
const fitChoices = [
  { value: "auto", text: "Авто" },
  { value: "cover", text: "Заполнить блок" },
  { value: "contain", text: "Показать целиком" },
];
const positionChoices = [
  { value: "center", text: "По центру" },
  { value: "left", text: "Слева" },
  { value: "right", text: "Справа" },
  { value: "top", text: "Сверху" },
  { value: "bottom", text: "Снизу" },
];

function dropdown(field, label, note, choices, sort) {
  return {
    field,
    type: "string",
    schema: { is_nullable: true },
    meta: {
      group, sort, width: "half", required: false, interface: "select-dropdown",
      translations: translations(label), note, options: { choices, allowNone: true },
      validation: { _or: [{ [field]: { _null: true } }, { [field]: { _in: choices.map(({ value }) => value) } }] },
    },
  };
}

const fields = [
  dropdown("image_fit", "Кадрирование", "По умолчанию — «Авто». «Заполнить блок» может обрезать края. «Показать целиком» сохраняет весь кадр.", fitChoices, 1),
  dropdown("image_position", "Выравнивание", "По умолчанию — по центру.", positionChoices, 2),
  dropdown("mobile_image_fit", "Кадрирование на телефоне", "Пустое поле наследует основное кадрирование, даже если отдельное фото для телефона не задано.", fitChoices, 3),
  dropdown("mobile_image_position", "Выравнивание на телефоне", "Пустое поле наследует основное выравнивание.", positionChoices, 4),
];

await withContentAdmin({ envFile: process.argv[2], name: "hero images" }, async (admin, readerId) => {
  const currentFields = await admin.request(readFieldsByCollection(collection));
  const currentGroup = currentFields.find(({ field }) => field === group);
  if (currentGroup && (currentGroup.type !== "alias" || !currentGroup.meta?.special?.includes("group"))) {
    throw new Error(`Incompatible group ${collection}.${group}.`);
  }
  for (const expected of fields) {
    const current = currentFields.find(({ field }) => field === expected.field);
    if (current && (
      current.type !== expected.type || !current.schema?.is_nullable ||
      current.meta?.group !== group || current.meta?.interface !== expected.meta.interface ||
      !isDeepStrictEqual(current.meta.validation, expected.meta.validation) ||
      !isDeepStrictEqual(current.meta.options?.choices, expected.meta.options.choices)
    )) {
      throw new Error(`Incompatible field ${collection}.${expected.field}.`);
    }
  }

  if (!currentGroup) {
    await admin.request(createField(collection, {
      field: group, type: "alias", schema: null,
      meta: {
        sort: Math.max(0, ...currentFields.map(({ meta }) => meta?.sort ?? 0)) + 1,
        interface: "group-detail", special: ["alias", "no-data", "group"],
        translations: translations("Настройки изображений"),
      },
    }));
  }
  for (const expected of fields) {
    if (!currentFields.some(({ field }) => field === expected.field)) {
      await admin.request(createField(collection, expected));
    }
  }

  const policy = await ensurePolicy(admin, "Website hero images reader", {
    collection, action: "read", fields: fields.map(({ field }) => field),
    permissions: { status: { _eq: "published" } },
  });
  await grantUserPolicy(admin, readerId, policy);
});
