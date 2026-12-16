import type { Href } from "@design_system/safe_url";

import { InvoiceFormFields } from "@billing/components/invoices/form";
import { useBillingTranslation } from "@billing/i18n";
import { useUiState } from "@core/lib/use_ui_state";
import { Button } from "@design_system/button";
import { focusFirstError } from "@design_system/focus_first_error";
import { Link } from "@design_system/link";
import { useForm } from "@inertiajs/react";
import { useEffect, useRef } from "react";

type Props = {
  createHref: Href;
  indexHref: Href | null;
  meta: { formToken: string };
  errors: Record<string, string>;
};

export function InvoicesNewContainer({ createHref, indexHref, meta, errors }: Props) {
  const t = useBillingTranslation();
  const form = useForm({ customerName: "", status: "open", total: "" });
  const formErrors: Record<string, string> = { ...errors, ...form.errors };
  const formRef = useRef<HTMLFormElement>(null);
  const errorSignature = JSON.stringify(formErrors);
  const [submitState, setSubmitState] = useUiState({ attempt: 0 });

  useEffect(() => {
    if (errorSignature !== "{}") focusFirstError(formRef.current ?? undefined);
  }, [errorSignature, submitState.attempt]);

  return (
    <section className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-display font-semibold">{t("invoices.new")}</h1>
      <form
        ref={formRef}
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitState({ attempt: submitState.attempt + 1 });
          form.transform((data) => ({ ...data, token: meta.formToken }));
          form.post(createHref, {
            onError: () => setTimeout(() => focusFirstError(formRef.current ?? undefined), 0),
          });
        }}
        className="mt-6 space-y-4"
      >
        <InvoiceFormFields
          customerName={form.data.customerName}
          status={form.data.status}
          total={form.data.total}
          baseError={formErrors.base}
          errors={formErrors}
          onCustomerNameChange={(value) => form.setData("customerName", value)}
          onStatusChange={(value) => form.setData("status", value)}
          onTotalChange={(value) => form.setData("total", value)}
        />
        <div className="flex items-center gap-3">
          <Button testId="billing.invoices.new.submit" type="submit" isPending={form.processing}>
            {t("invoices.create")}
          </Button>
          {indexHref ? (
            <Link testId="billing.invoices.new.back" href={indexHref}>
              {t("invoices.back")}
            </Link>
          ) : null}
        </div>
      </form>
    </section>
  );
}
