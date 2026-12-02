export const privacyDocuments = {
  policy: {
    title: "Политика обработки персональных данных",
    description: "Как обрабатываются данные, которые вы указываете в заявке на сайте.",
  },
  consent: {
    title: "Согласие на обработку персональных данных",
    description: "На что вы даёте согласие при отправке заявки на сайте.",
  },
} as const;

export type PrivacyDocumentKind = keyof typeof privacyDocuments;

export interface PrivacyOperator {
  email: string;
  identity?: {
    proprietorName: string;
    inn: string;
    ogrnip: string;
    address?: string;
  };
}
