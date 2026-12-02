import { readSingleton } from "@directus/sdk";
import { z } from "zod";
import engineerDesktop from "@/assets/AboutCompany/EngineerDesktop.jpg";
import { directus, getDirectusPublicUrl } from "@/shared/lib/directus/Directus";
import { canTransformDirectusImage, getDirectusAssetUrl } from "@/shared/lib/utils/getDirectusAssetUrl";
import type { ImageSource } from "@/shared/lib/utils/getResponsiveImage";
import localAbout from "./model/localAbout.json";

const requiredText = z.string().trim().min(1, "Enter a non-empty value.");
const aboutSchema = z.object({
  eyebrow: requiredText,
  title: requiredText,
  description: requiredText,
  engineer_name: requiredText,
  engineer_role: requiredText,
  engineer_credentials: requiredText,
  engineer_photo_alt: z.string().trim().nullable(),
  engineer_photo: z.object({
    id: z.uuid(),
    type: z.string().startsWith("image/"),
    width: z.number().int().positive().nullable(),
    height: z.number().int().positive().nullable(),
  }).nullable(),
  warranty_title: requiredText,
  warranty_description: requiredText,
  quote_main: requiredText,
  quote_continuation: requiredText,
  card_1_title: requiredText,
  card_1_description: requiredText,
  card_2_title: requiredText,
  card_2_description: requiredText,
  card_3_title: requiredText,
  card_3_description: requiredText,
  card_4_title: requiredText,
  card_4_description: requiredText,
  cta_label: requiredText,
});

const localPhoto = {
  source: engineerDesktop,
  alt: localAbout.engineer_photo_alt,
};

function toAboutCompany(
  content: Omit<z.infer<typeof aboutSchema>, "engineer_photo">,
  photo: { source: ImageSource; alt: string },
) {
  return {
    eyebrow: content.eyebrow,
    title: content.title,
    description: content.description,
    engineer: {
      photo,
      name: content.engineer_name,
      role: content.engineer_role,
      credentials: content.engineer_credentials,
    },
    warranty: { title: content.warranty_title, description: content.warranty_description },
    quote: { main: content.quote_main, continuation: content.quote_continuation },
    cards: ([1, 2, 3, 4] as const).map((slot) => ({
      title: content[`card_${slot}_title`],
      description: content[`card_${slot}_description`],
    })),
    ctaLabel: content.cta_label,
  };
}

export async function getAboutCompany() {
  if (!directus) return toAboutCompany(localAbout, localPhoto);

  const content = await directus.request(readSingleton("about_section", {
    fields: [
      "id", "eyebrow", "title", "description", "engineer_name", "engineer_role", "engineer_credentials",
      "engineer_photo_alt", "warranty_title", "warranty_description", "quote_main", "quote_continuation",
      "card_1_title", "card_1_description", "card_2_title", "card_2_description",
      "card_3_title", "card_3_description", "card_4_title", "card_4_description", "cta_label",
      { engineer_photo: ["id", "type", "width", "height"] },
    ],
  })).catch((cause: unknown) => {
    throw new Error("Failed to load the About section. Run npm run directus:setup:about and check Directus read permissions.", { cause });
  });
  if (!content?.id) return toAboutCompany(localAbout, localPhoto);

  const result = aboutSchema.safeParse(content);
  if (!result.success) {
    const fields = result.error.issues.map(({ path }) => path.join("."));
    throw new Error(`Invalid About section fields: ${fields.join(", ")}.`);
  }

  const file = result.data.engineer_photo;
  const photo = file
    ? {
      source: {
        src: getDirectusAssetUrl(directus.url, file.id),
        publicSrc: getDirectusAssetUrl(getDirectusPublicUrl(directus.url), file.id),
        width: file.width ?? undefined,
        height: file.height ?? undefined,
        optimize: canTransformDirectusImage(file.type),
      },
      alt: result.data.engineer_photo_alt ?? "",
    }
    : localPhoto;
  return toAboutCompany(result.data, photo);
}
