import type { InvoiceFormIssue } from "@billing/forms/invoices/invoice_form.types";
import type { Href } from "@design_system/safe_url";

import { InvoicesFormFields } from "@billing/components/invoices/form";
import { InvoiceForm } from "@billing/forms/invoices/invoice_form";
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

function clientErrorMessages(
  issues: InvoiceFormIssue[],
  t: (key: string) => string,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    switch (issue.field) {
      case "customerName":
        errors.customerName = t(
          issue.code === "blank"
            ? "invoices.errors.customer_name_blank"
            : "invoices.errors.customer_name_too_long",
        );
        break;
      case "status":
        errors.status = t("invoices.errors.status_invalid");
        break;
      case "total":
        errors.total = t(
          issue.code === "blank" ? "invoices.errors.total_blank" : "invoices.errors.total_invalid",
        );
        break;
    }
  }
  return errors;
}

export function InvoicesNewContainer({ createHref, indexHref, meta, errors }: Props) {
  const t = useBillingTranslation();
  const form = useForm({ customerName: "", status: "open", total: "" });
  const [submitState, setSubmitState] = useUiState({ attempt: 0 });
  const formRef = useRef<HTMLFormElement>(null);
  const invoiceForm = InvoiceForm.fromPlain(form.data);
  const hasServerErrors = Object.keys(errors).length > 0 || Object.keys(form.errors).length > 0;
  const clientErrors =
    submitState.attempt > 0 && !hasServerErrors ? clientErrorMessages(invoiceForm.issues(), t) : {};
  const formErrors: Record<string, string> = { ...clientErrors, ...errors, ...form.errors };
  const errorSignature = JSON.stringify(formErrors);

  useEffect(() => {
    if (errorSignature === "{}") return;
    const timer = setTimeout(() => focusFirstError(formRef.current ?? undefined), 0);
    return () => clearTimeout(timer);
  }, [errorSignature, submitState.attempt]);

  function submit() {
    if (form.processing) return;
    setSubmitState({ attempt: submitState.attempt + 1 });
    form.transform((data) => ({ ...data, token: meta.formToken }));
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
        <InvoicesFormFields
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
            <Link testId="billing.invoices.new.back.link" href={indexHref}>
              <span data-testid="billing.invoices.new.back">{t("invoices.back")}</span>
            </Link>
          ) : null}
        </div>
      </form>
    </section>
  );
}
