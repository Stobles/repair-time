import { readFile } from "node:fs/promises";
import {
  createFolder, createRelation, readFiles, readFolders, readRelationByCollection,
  readSingleton, updateSingleton, uploadFiles,
} from "@directus/sdk";
import { allowPublicFiles, ensurePolicy, grantUserPolicy } from "./directusAccess.mjs";
import { ensureCollection, translations, withContentAdmin } from "./directusContent.mjs";
import localAbout from "../src/features/about-company/model/localAbout.json" with { type: "json" };

const collection = "about_section";
const folderName = "О компании — фото";
const portraitFilename = "EngineerDesktop.jpg";

function textField(field, label, { multiline = false, optional = false } = {}) {
  return {
    field,
    type: multiline ? "text" : "string",
    schema: { is_nullable: optional },
    meta: {
      interface: multiline ? "input-multiline" : "input",
      required: !optional,
      translations: translations(label),
    },
  };
}

function fieldGroup(field, label, sort, fields) {
  return [
    {
      field,
      type: "alias",
      schema: null,
      meta: {
        interface: "group-detail", special: ["alias", "no-data", "group"],
        translations: translations(label), sort,
      },
    },
    ...fields.map((child, index) => ({
      ...child,
      meta: { ...child.meta, group: field, sort: index + 1 },
    })),
  ];
}

function collectionFields(folder) {
  return [
    {
      field: "id", type: "uuid",
      schema: { is_primary_key: true, is_nullable: false },
      meta: { special: ["uuid"], hidden: true, readonly: true },
    },
    ...fieldGroup("intro", "О компании", 1, [
      textField("eyebrow", "Надзаголовок"),
      textField("title", "Заголовок"),
      textField("description", "Описание компании", { multiline: true }),
    ]),
    ...fieldGroup("engineer", "Главный инженер", 2, [
      textField("engineer_name", "Имя"),
      textField("engineer_role", "Должность и стаж"),
      textField("engineer_credentials", "Членство и допуск СРО"),
      {
        field: "engineer_photo", type: "uuid", schema: { is_nullable: true },
        meta: {
          interface: "file-image", special: ["file"], translations: translations("Фотография"),
          options: { folder },
        },
      },
      textField("engineer_photo_alt", "Альтернативный текст фотографии", { optional: true }),
    ]),
    ...fieldGroup("warranty", "Гарантия", 3, [
      textField("warranty_title", "Заголовок"),
      textField("warranty_description", "Срок и условия"),
    ]),
    ...fieldGroup("quote", "Цитата", 4, [
      textField("quote_main", "Основная часть", { multiline: true }),
      textField("quote_continuation", "Продолжение после тире", { multiline: true }),
    ]),
    ...[1, 2, 3, 4].flatMap((slot) => fieldGroup(`card_${slot}`, `Компетенция ${slot}`, slot + 4, [
      textField(`card_${slot}_title`, "Заголовок"),
      textField(`card_${slot}_description`, "Описание", { multiline: true }),
    ])),
    ...fieldGroup("cta", "Кнопка", 9, [
      textField("cta_label", "Текст кнопки и заголовок диалога"),
    ]),
  ];
}

async function ensurePortrait(admin, folder) {
  const matches = await admin.request(readFiles({
    fields: ["id"], limit: 2,
    filter: { folder: { _eq: folder }, filename_download: { _eq: portraitFilename } },
  }));
  if (matches.length > 1) throw new Error(`Duplicate About portrait: ${portraitFilename}`);
  if (matches[0]) return matches[0].id;

  const content = await readFile(new URL(`../src/assets/AboutCompany/${portraitFilename}`, import.meta.url));
  const form = new FormData();
  form.append("folder", folder);
  form.append("file", new Blob([content], { type: "image/jpeg" }), portraitFilename);
  return (await admin.request(uploadFiles(form))).id;
}

await withContentAdmin({ envFile: process.argv[2], name: "about company" }, async (admin, readerId) => {
  const folders = await admin.request(readFolders({
    fields: ["id"], limit: 2, filter: { name: { _eq: folderName }, parent: { _null: true } },
  }));
  if (folders.length > 1) throw new Error(`Multiple folders named ${folderName}`);
  const { id: folder } = folders[0] ?? await admin.request(createFolder({ name: folderName }));
  const fields = collectionFields(folder);
  await ensureCollection(admin, collection, fields, {
    singleton: true, icon: "business", translations: translations("О компании"),
  });

  const relations = await admin.request(readRelationByCollection(collection));
  const relation = relations.find(({ field }) => field === "engineer_photo");
  if (!relation) {
    await admin.request(createRelation({
      collection, field: "engineer_photo", related_collection: "directus_files",
      schema: { on_delete: "SET NULL" },
    }));
  } else if (relation.related_collection !== "directus_files" || relation.schema?.on_delete !== "SET NULL") {
    throw new Error(`Incompatible relation ${collection}.engineer_photo.`);
  }

  const about = await admin.request(readSingleton(collection, { fields: ["id"] }));
  if (!about?.id) {
    const engineerPhoto = await ensurePortrait(admin, folder);
    await admin.request(updateSingleton(collection, { ...localAbout, engineer_photo: engineerPhoto }));
  }

  const folderFilter = { folder: { _eq: folder } };
  const policy = await ensurePolicy(admin, "Website about company reader", [
    { collection, action: "read", fields: fields.filter(({ schema }) => schema).map(({ field }) => field) },
    { collection: "directus_files", action: "read", fields: ["id", "type", "width", "height"], permissions: folderFilter },
  ]);
  await grantUserPolicy(admin, readerId, policy);
  await allowPublicFiles(admin, folderFilter);
});
