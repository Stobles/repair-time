import type { ImageFit, ImagePosition } from "../utils/getResponsiveImageClasses";
import type { ToggleableSectionKey } from "./sectionLabels";

type CardSlot = 1 | 2 | 3 | 4;
type DirectusAdvantages = {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
} & Record<`card_${CardSlot}_${"title" | "description" | "caption"}`, string>
  & Record<`card_${CardSlot}_icon`, string | null>;

interface DirectusFile {
  id: string;
  description: string | null;
  type: string | null;
  width: number | null;
  height: number | null;
}

interface DirectusCompanyDetails {
  id: string;
  phone: string;
  email: string;
  telegram_phone: string;
  whatsapp_phone: string;
  proprietor_name: string | null;
  inn: string | null;
  ogrnip: string | null;
  company_name?: string | null;
  logo?: string | DirectusFile | null;
  operator_address?: string | null;
}

type DirectusAboutSection = {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  engineer_photo: string | DirectusFile | null;
  engineer_photo_alt: string | null;
  engineer_name: string;
  engineer_role: string;
  engineer_credentials: string;
  warranty_title: string;
  warranty_description: string;
  quote_main: string;
  quote_continuation: string;
  cta_label: string;
} & Record<`card_${CardSlot}_${"title" | "description"}`, string>;

interface DirectusWorkProcessSection {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  oversight_text: string;
  step_items: string[] | DirectusWorkProcessStep[];
}

interface DirectusWorkProcessStep {
  id: string;
  section_id: string | DirectusWorkProcessSection;
  sort: number | null;
  title: string;
  description: string;
  icon_image: string | DirectusFile | null;
  note: string | null;
  success: boolean;
}

interface DirectusHeroSlide {
  id: string;
  badge: string | null;
  title: string;
  description: string;
  image: string | DirectusFile;
  mobile_image: string | DirectusFile | null;
  image_alt: string;
  image_fit: ImageFit | null;
  image_position: ImagePosition | null;
  mobile_image_fit: ImageFit | null;
  mobile_image_position: ImagePosition | null;
  status: "draft" | "published" | "archived";
  sort: number | null;
}

interface DirectusPropertyType {
  id: string;
  name: string;
  sort: number;
  is_active: boolean;
}

interface DirectusFaqItem {
  id: string;
  question: string;
  answer: string;
  sort: number | null;
}

interface DirectusReview {
  id: string;
  author: string;
  quote: string;
  rating: number;
  details: string | null;
  sort: number | null;
}

interface DirectusCallbackRequest {
  id: string;
  date_created: string;
  name: string;
  phone: string;
  property: string | DirectusPropertyType;
  message: string;
}

interface DirectusPricingItem {
  id: string;
  sort: number | null;
  title: string;
  description: string;
  price_from: number;
  price_unit: string;
  is_featured: boolean;
  features: unknown;
}

interface DirectusPortfolioProjectFile {
  id: string;
  project_id: string | DirectusPortfolioProject;
  file_id: string | DirectusFile;
  sort: number | null;
}

interface DirectusPortfolioProject {
  id: string;
  title: string;
  description: string;
  preview_title: string | null;
  preview_text: string | null;
  badge: string | null;
  specifications: unknown;
  photos: string[] | DirectusPortfolioProjectFile[];
  status: "draft" | "published" | "archived";
  sort: number | null;
}

export interface DirectusSchema {
  about_section: DirectusAboutSection;
  work_process_section: DirectusWorkProcessSection;
  work_process_steps: DirectusWorkProcessStep[];
  company_details: DirectusCompanyDetails;
  advantages_section: DirectusAdvantages;
  section_visibility: Record<ToggleableSectionKey, boolean> & { id: string };
  directus_files: DirectusFile[];
  hero_slides: DirectusHeroSlide[];
  faq_items: DirectusFaqItem[];
  reviews: DirectusReview[];
  pricing_items: DirectusPricingItem[];
  portfolio_projects: DirectusPortfolioProject[];
  portfolio_project_files: DirectusPortfolioProjectFile[];
  property_types: DirectusPropertyType[];
  callback_requests: DirectusCallbackRequest[];
}
