import type { InvoiceFormPlain } from "@billing/forms/invoices/invoice_form.types";
import type { Href } from "@design_system/safe_url";

import { InvoiceFormFields } from "@billing/components/invoices/form";
import { InvoiceForm, initialInvoiceForm } from "@billing/forms/invoices/invoice_form";
import { useBillingTranslation } from "@billing/i18n";
import { useUiState } from "@core/lib/use_ui_state";
import { Button } from "@design_system/button";
import { focusFirstError } from "@design_system/focus_first_error";
import { Link } from "@design_system/link";
import { useForm } from "@inertiajs/react";
import { useEffect, useRef } from "react";

type Props = {
  createHref: Href;
  indexHref: Href;
  currency: string;
  exponent: number;
  meta: { formToken: string };
  errors: Record<string, string>;
};

const ISSUE_KEYS = {
  blank: "invoices.errors.blank",
  too_long: "invoices.errors.too_long",
  invalid: "invoices.errors.invalid",
} as const;

function localErrorsFor(
  t: (key: string) => string,
  values: InvoiceFormPlain,
  exponent: number,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of InvoiceForm.fromPlain(values).issues(exponent)) {
    errors[issue.field] = t(ISSUE_KEYS[issue.code]);
  }
  return errors;
}

export function InvoicesNewContainer({
  createHref,
  indexHref,
  currency,
  exponent,
  meta,
  errors,
}: Props) {
  const t = useBillingTranslation();
  const form = useForm<InvoiceFormPlain>(initialInvoiceForm());
  const formRef = useRef<HTMLFormElement>(null);
  const [submitState, setSubmitState] = useUiState({ attempt: 0 });
  const localErrors = submitState.attempt > 0 ? localErrorsFor(t, form.data, exponent) : {};
  const formErrors: Record<string, string> = { ...localErrors, ...errors, ...form.errors };
  const errorSignature = JSON.stringify(formErrors);

  useEffect(() => {
    if (errorSignature !== "{}") focusFirstError(formRef.current ?? undefined);
  }, [errorSignature, submitState.attempt]);

  function submit() {
    if (form.processing) return;

    setSubmitState({ attempt: submitState.attempt + 1 });
    if (InvoiceForm.fromPlain(form.data).issues(exponent).length > 0) return;

    form.transform((values) => ({
      ...InvoiceForm.fromPlain(values).toPayload(),
      token: meta.formToken,
    }));
    form.post(createHref, {
      onError: () => setTimeout(() => focusFirstError(formRef.current ?? undefined), 0),
    });
  }

  return (
    <section className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-display font-semibold" data-testid="billing.invoices.new.title">
        {t("invoices.new")}
      </h1>
      <form
        ref={formRef}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className="mt-6 space-y-4"
      >
        <InvoiceFormFields
          customerName={form.data.customerName}
          status={form.data.status}
          total={form.data.total}
          currency={currency}
          baseError={formErrors.base}
          errors={formErrors}
          onCustomerNameChange={(value) => form.setData("customerName", value)}
          onStatusChange={(value) => form.setData("status", value)}
          onTotalChange={(value) => form.setData("total", value)}
        />
        <div className="flex items-center gap-4">
          <Button testId="billing.invoices.new.submit" type="submit" isPending={form.processing}>
            {t("invoices.save")}
          </Button>
          <Link testId="billing.invoices.new.back.link" href={indexHref}>
            <span data-testid="billing.invoices.new.back">{t("invoices.back")}</span>
          </Link>
        </div>
      </form>
    </section>
  );
}
