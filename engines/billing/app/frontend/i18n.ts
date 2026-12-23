import i18next from "i18next";

export function useBillingTranslation() {
  return (key: string, options?: Record<string, unknown>): string =>
    i18next.t(key, { ns: "billing", ...options });
}

export function useCoreFieldErrorTranslation() {
  return (code: string): string =>
    i18next.t(`errors.fields.${code}`, {
      ns: "core",
      defaultValue: i18next.t("errors.fields.invalid", { ns: "core" }),
    });
}
