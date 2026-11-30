import { readSingleton } from "@directus/sdk";
import { z } from "zod";
import { baseHref } from "@/shared/lib/BasePath";
import { directus } from "@/shared/lib/directus/Directus";
import { getDirectusAssetUrl } from "@/shared/lib/utils/getDirectusAssetUrl";
import localWorkProcess from "./model/localWorkProcess.json";

const requiredText = z.string().trim().min(1, "Enter a non-empty value.");
const workStepSchema = z.object({
  icon_image: z.union([
    z.object({ id: z.uuid(), type: z.string().nullable() }),
    z.string().regex(/^work-[a-z]+\.svg$/),
  ]).nullish(),
  title: requiredText,
  description: requiredText,
  note: z.string().nullish().transform((value) => value?.trim() || undefined),
  success: z.boolean().nullish().transform((value) => value ?? false),
});

const workProcessSchema = z.object({
  eyebrow: requiredText,
  title: requiredText,
  description: requiredText,
  oversight_text: requiredText,
  steps: z.array(workStepSchema).min(1, "Add at least one step."),
});

export async function getWorkProcess() {
  const content = directus && await directus.request(readSingleton("work_process_section", {
    fields: [
      "id", "eyebrow", "title", "description", "oversight_text",
      { step_items: ["title", "description", "note", "success", { icon_image: ["id", "type"] }] },
    ],
    deep: { step_items: { _sort: ["sort", "id"], _limit: -1 } },
  })).catch((cause: unknown) => {
    throw new Error("Failed to load the Work Process section. Run npm run directus:setup:work-process and check Directus read permissions.", { cause });
  });

  const result = workProcessSchema.safeParse(content?.id ? { ...content, steps: content.step_items } : localWorkProcess);
  if (!result.success) {
    const issues = result.error.issues.map(({ path, message }) => `${path.join(".")}: ${message}`);
    throw new Error(`Invalid Work Process section fields: ${issues.join("; ")}`);
  }
  const url = directus?.url;
  return {
    ...result.data,
    steps: result.data.steps.map(({ icon_image: image, ...step }) => {
      if (typeof image === "string") return { ...step, iconImageSrc: `${baseHref}icons/work-process/${image}` };
      const iconImageSrc = url && image?.type?.startsWith("image/") ? getDirectusAssetUrl(url, image.id) : undefined;
      return { ...step, iconImageSrc };
    }),
  };
}
