import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import {
  createField, createFolder, createItems, createRelation, deleteField, readFieldsByCollection, readFiles, readFolders,
  readItems, readRelationByCollection, readSingleton, updateField, updateItems, updateSingleton, uploadFiles,
} from "@directus/sdk";
import { allowPublicFiles, ensurePolicy, grantUserPolicy } from "./directusAccess.mjs";
import { ensureCollection, translations, withContentAdmin } from "./directusContent.mjs";
import localWorkProcess from "../src/features/work-process/model/localWorkProcess.json" with { type: "json" };

const sectionCollection = "work_process_section";
const stepCollection = "work_process_steps";
const folderName = "Этапы работы — иконки";
const legacyStepsNote = "Архив этапов до переноса в связанную коллекцию.";
const { steps: localSteps, ...localSection } = localWorkProcess;
const iconTitles = {
  consultation: "Консультация",
  measurement: "Замер",
  estimate: "Смета и договор",
  delivery: "Доставка",
  finishing: "Отделка",
  handover: "Приёмка",
};

const idField = {
  field: "id", type: "uuid",
  schema: { is_primary_key: true, is_nullable: false },
  meta: { special: ["uuid"], hidden: true, readonly: true },
};

function textField(field, label, sort, { multiline = false, required = true } = {}) {
  return {
    field,
    type: multiline ? "text" : "string",
    schema: { is_nullable: !required },
    meta: {
      interface: multiline ? "input-multiline" : "input", required, sort, translations: translations(label),
    },
  };
}

const sectionFields = [
  idField,
  textField("eyebrow", "Надзаголовок", 1),
  textField("title", "Заголовок", 2),
  textField("description", "Вводный текст", 3, { multiline: true }),
  textField("oversight_text", "Подпись после числа шагов", 4),
];

function stepFields(folder) {
  return [
    idField,
    {
      field: "section_id", type: "uuid", schema: { is_nullable: false },
      meta: { interface: "select-dropdown-m2o", special: ["m2o"], hidden: true },
    },
    {
      field: "sort", type: "integer", schema: { is_nullable: true },
      meta: { interface: "input", hidden: true },
    },
    textField("title", "Заголовок", 1),
    textField("description", "Описание", 2, { multiline: true }),
    {
      field: "icon_image", type: "uuid", schema: { is_nullable: true },
      meta: {
        interface: "file-image", special: ["file"], sort: 4,
        translations: translations("Изображение иконки"),
        options: {
          folder, filter: { folder: { _eq: folder } }, crop: false, allowedMimeTypes: ["image/*"],
        },
      },
    },
    textField("note", "Подпись", 5, { required: false }),
    {
      field: "success", type: "boolean", schema: { is_nullable: false, default_value: false },
      meta: { interface: "boolean", sort: 6, translations: translations("Выделить этап") },
    },
  ];
}

async function ensureStepRelations(admin) {
  const fields = await admin.request(readFieldsByCollection(sectionCollection));
  const stepItems = fields.find(({ field }) => field === "step_items");
  if (!stepItems) {
    await admin.request(createField(sectionCollection, {
      field: "step_items", type: "alias", schema: null,
      meta: {
        interface: "list-o2m", special: ["o2m"], sort: 5, translations: translations("Этапы"),
        options: { template: "{{title}}", enableSelect: false },
      },
    }));
  } else if (stepItems.type !== "alias" || stepItems.meta?.interface !== "list-o2m") {
    throw new Error(`Incompatible field ${sectionCollection}.step_items.`);
  }

  const relations = await admin.request(readRelationByCollection(stepCollection));
  for (const expected of [
    {
      field: "section_id", related_collection: sectionCollection,
      schema: { on_delete: "CASCADE" },
      meta: { one_field: "step_items", sort_field: "sort", one_deselect_action: "delete" },
    },
    { field: "icon_image", related_collection: "directus_files", schema: { on_delete: "SET NULL" } },
  ]) {
    const current = relations.find(({ field }) => field === expected.field);
    if (!current) {
      await admin.request(createRelation({ collection: stepCollection, ...expected }));
    } else if (
      current.related_collection !== expected.related_collection ||
      current.schema?.on_delete !== expected.schema.on_delete ||
      Object.entries(expected.meta ?? {}).some(([key, value]) => current.meta?.[key] !== value)
    ) {
      throw new Error(`Incompatible relation ${stepCollection}.${expected.field}.`);
    }
  }
  return fields.find(({ field }) => field === "steps");
}

function toStepRows(steps, iconIds) {
  return steps.map(({ title, description, note, success }, index) => ({
    title, description, sort: index + 1, note: note || null,
    success: success ?? false, icon_image: iconIds[index],
  }));
}

async function ensureIconFiles(admin, folder) {
  const assets = Object.entries(iconTitles).map(([name, title]) => ({ title, filename: `work-${name}.svg` }));
  const existing = await admin.request(readFiles({
    fields: ["id", "filename_download", "type"],
    filter: { folder: { _eq: folder }, filename_download: { _in: assets.map(({ filename }) => filename) } },
    limit: -1,
  }));

  const ids = new Map();
  for (const { title, filename } of assets) {
    const matches = existing.filter(({ filename_download }) => filename_download === filename);
    if (matches.length > 1 || (matches[0] && matches[0].type !== "image/svg+xml")) {
      throw new Error(`Conflicting Work Process icon file: ${filename}`);
    }
    if (matches[0]) {
      ids.set(filename, matches[0].id);
      continue;
    }
    const content = await readFile(new URL(`../public/icons/work-process/${filename}`, import.meta.url));
    const form = new FormData();
    form.append("folder", folder);
    form.append("title", title);
    form.append("file", new Blob([content], { type: "image/svg+xml" }), filename);
    ids.set(filename, (await admin.request(uploadFiles(form))).id);
  }
  return ids;
}

function legacyIconId(files, icon) {
  return files.get(`work-${icon}.svg`) ?? files.get("work-estimate.svg");
}

async function migrateStandardIcons(admin, files) {
  const missingImage = { icon_image: { _null: true } };
  const steps = await admin.request(readItems(stepCollection, {
    fields: ["id", "icon"], filter: missingImage, limit: -1,
  }));
  for (const { id, icon } of steps) {
    await admin.request(updateItems(stepCollection, {
      filter: { id: { _eq: id }, ...missingImage },
    }, { icon_image: legacyIconId(files, icon) }));
  }
  const remaining = await admin.request(readItems(stepCollection, {
    fields: ["id"], filter: missingImage, limit: 1,
  }));
  if (remaining.length > 0) throw new Error("Some Work Process steps still have no image. Rerun setup before removing the old icon field.");
}

function migrationStepId(sectionId, index) {
  const bytes = createHash("sha256").update(`${stepCollection}/${sectionId}/${index}`).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x80;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return bytes.toString("hex").replace(/^(........)(....)(....)(....)(............)$/, "$1-$2-$3-$4-$5");
}

async function archiveLegacySteps(admin) {
  await admin.request(updateField(sectionCollection, "steps", {
    schema: { is_nullable: true },
    meta: { hidden: true, readonly: true, required: false, note: legacyStepsNote },
  }));
}

async function migrateLegacySteps(admin, section, files) {
  const { steps } = section;
  if (!Array.isArray(steps) || steps.length === 0) {
    throw new Error("Expected at least one step in the existing Work Process repeater.");
  }

  // A short-lived version of the repeater stored the Studio image editor's markup.
  const iconIds = steps.map(({ icon_image }) => {
    if (typeof icon_image !== "string") return undefined;
    const src = icon_image.match(/<img\b[^>]*?\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    return (src?.[1] ?? src?.[2])?.match(/(?:^|\/)assets\/([0-9a-f-]{36})(?:[?#]|$)/i)?.[1]?.toLowerCase();
  });
  const ids = [...new Set(iconIds.filter((id) =>
    id && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id),
  ))];
  const images = ids.length > 0 ? await admin.request(readFiles({
    fields: ["id"],
    filter: { id: { _in: ids }, type: { _starts_with: "image/" } },
    limit: -1,
  })) : [];
  const availableIds = new Set(images.map(({ id }) => id));
  const rows = toStepRows(steps, iconIds.map((id, index) =>
    availableIds.has(id) ? id : legacyIconId(files, steps[index].icon),
  ));

  const existing = await admin.request(readItems(stepCollection, {
    fields: ["title", "description", "sort", "note", "success", "icon_image"],
    filter: { section_id: { _eq: section.id } }, sort: ["sort", "id"], limit: -1,
  }));
  if (existing.length === 0) {
    await admin.request(createItems(stepCollection, rows.map((row, index) => ({
      ...row, id: migrationStepId(section.id, index), section_id: section.id,
    }))));
  } else if (existing.length !== rows.length || existing.some((row, index) =>
    Object.entries(rows[index]).some(([key, value]) => row[key] !== value),
  )) {
    throw new Error("Work Process already has different linked steps. Resolve the migration conflict before hiding the repeater.");
  }
  await archiveLegacySteps(admin);
}

await withContentAdmin({ envFile: process.argv[2], name: "work process" }, async (admin, readerId) => {
  await ensureCollection(admin, sectionCollection, sectionFields, {
    singleton: true, icon: "format_list_numbered", translations: translations("Этапы работы"),
  });

  const folders = await admin.request(readFolders({
    fields: ["id"], limit: 2, filter: { name: { _eq: folderName }, parent: { _null: true } },
  }));
  if (folders.length > 1) throw new Error(`Multiple folders named ${folderName}`);
  const { id: folder } = folders[0] ?? await admin.request(createFolder({ name: folderName }));
  const fields = stepFields(folder);
  await ensureCollection(admin, stepCollection, fields, {
    hidden: true, icon: "checklist", translations: translations("Этапы процесса"),
    display_template: "{{title}}", sort_field: "sort",
  });
  const iconFiles = await ensureIconFiles(admin, folder);
  const standardIconField = (await admin.request(readFieldsByCollection(stepCollection)))
    .find(({ field }) => field === "icon");
  if (standardIconField) await migrateStandardIcons(admin, iconFiles);

  const legacyField = await ensureStepRelations(admin);
  const migrating = legacyField && legacyField.meta?.note !== legacyStepsNote;
  const content = await admin.request(readSingleton(sectionCollection, { fields: migrating ? ["id", "steps"] : ["id"] }));
  if (!content?.id) {
    await admin.request(updateSingleton(sectionCollection, {
      ...localSection,
      ...(legacyField ? { steps: localSteps } : {}),
      step_items: { create: toStepRows(localSteps, localSteps.map(({ icon_image }) => iconFiles.get(icon_image))) },
    }));
    if (migrating) await archiveLegacySteps(admin);
  } else if (migrating) {
    await migrateLegacySteps(admin, content, iconFiles);
  }

  const readerPolicy = await ensurePolicy(admin, "Website work process content reader", [
    { collection: sectionCollection, action: "read", fields: [...sectionFields.map(({ field }) => field), "step_items"] },
    { collection: stepCollection, action: "read", fields: fields.map(({ field }) => field) },
  ], ["icon"]);
  await grantUserPolicy(admin, readerId, readerPolicy);
  if (standardIconField) await admin.request(deleteField(stepCollection, "icon"));

  const folderFilter = { folder: { _eq: folder }, type: { _starts_with: "image/" } };
  const iconPolicy = await ensurePolicy(admin, "Website work step icons reader", {
    collection: "directus_files", action: "read", fields: ["id", "type"], permissions: folderFilter,
  });
  await grantUserPolicy(admin, readerId, iconPolicy);
  await allowPublicFiles(admin, folderFilter);
});
