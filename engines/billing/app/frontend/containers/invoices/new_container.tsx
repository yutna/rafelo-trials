import type { InvoiceFormStatus } from "@billing/forms/invoices/invoice_form.types";
import type { Href } from "@design_system/safe_url";

import { InvoiceFormFields } from "@billing/components/invoices/form";
import { InvoiceForm } from "@billing/forms/invoices/invoice_form";
import { INVOICE_FORM_STATUSES } from "@billing/forms/invoices/invoice_form.constants";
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
  currency: { code: string; exponent: number };
  meta: { formToken: string };
  errors: Record<string, string>;
};

export function InvoicesNewContainer({ createHref, indexHref, currency, meta, errors }: Props) {
  const t = useBillingTranslation();
  const form = useForm({ customerName: "", status: "open", total: "" });
  const formRef = useRef<HTMLFormElement>(null);
  const [submitState, setSubmitState] = useUiState({ attempt: 0 });

  const invoiceForm = InvoiceForm.fromPlain({
    customerName: form.data.customerName,
    status: form.data.status,
    total: form.data.total,
    currency,
  });

  const clientErrors: Record<string, string> = {};
  if (submitState.attempt > 0) {
    for (const issue of invoiceForm.issues()) {
      if (!(issue.field in clientErrors)) {
        clientErrors[issue.field] = t(`invoices.form.errors.${issue.code}`);
      }
    }
  }

  const formErrors: Record<string, string> = { ...clientErrors, ...errors, ...form.errors };
  const errorSignature = JSON.stringify(formErrors);

  useEffect(() => {
    if (errorSignature !== "{}") focusFirstError(formRef.current ?? undefined);
  }, [errorSignature, submitState.attempt]);

  const statusLabels: Record<InvoiceFormStatus, string> = {
    open: t("invoices.statuses.open"),
    paid: t("invoices.statuses.paid"),
    cancelled: t("invoices.statuses.cancelled"),
  };
  const statusOptions = INVOICE_FORM_STATUSES.map((status) => ({
    id: status,
    label: statusLabels[status],
  }));

  function submit() {
    if (form.processing) return;

    setSubmitState({ attempt: submitState.attempt + 1 });
    if (invoiceForm.issues().length > 0) return;

    form.transform((values) => ({
      ...InvoiceForm.fromPlain({ ...values, currency }).payload(),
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
          statusOptions={statusOptions}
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
            <span data-testid="billing.invoices.new.back">{t("invoices.title")}</span>
          </Link>
        </div>
      </form>
    </section>
  );
}
