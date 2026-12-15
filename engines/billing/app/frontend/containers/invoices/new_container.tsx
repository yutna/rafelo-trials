import type {
  InvoiceFormIssue,
  InvoiceFormPlain,
} from "@billing/forms/invoices/invoice_form.types";
import type { Href } from "@design_system/safe_url";

import { InvoiceFormFields } from "@billing/components/invoices/form";
import { initialInvoiceForm, InvoiceForm } from "@billing/forms/invoices/invoice_form";
import { useBillingTranslation } from "@billing/i18n";
import { useUiState } from "@core/lib/use_ui_state";
import { Button } from "@design_system/button";
import { focusFirstError } from "@design_system/focus_first_error";
import { Link } from "@design_system/link";
import { useForm } from "@inertiajs/react";
import { useEffect, useRef } from "react";

const ISSUE_KEYS = {
  blank: "invoices.validation.blank",
  too_long: "invoices.validation.too_long",
  invalid: "invoices.validation.invalid",
} as const;

type Props = {
  createHref: Href;
  indexHref: Href;
  meta: { formToken: string };
  errors: Record<string, string>;
};

export function InvoicesNewContainer({ createHref, indexHref, meta, errors }: Props) {
  const t = useBillingTranslation();
  const form = useForm<InvoiceFormPlain>(initialInvoiceForm());
  const formRef = useRef<HTMLFormElement>(null);
  const [submitState, setSubmitState] = useUiState({ attempt: 0 });
  const model = InvoiceForm.fromPlain(form.data);
  const serverErrors: Record<string, string> = { ...errors, ...form.errors };
  const clientErrors: Record<string, string> =
    submitState.attempt > 0 && Object.keys(serverErrors).length === 0
      ? issueMessages(model.issues(), t)
      : {};
  const formErrors: Record<string, string> = { ...clientErrors, ...serverErrors };
  const errorSignature = JSON.stringify(formErrors);

  useEffect(() => {
    if (errorSignature !== "{}") focusFirstError(formRef.current ?? undefined);
  }, [errorSignature, submitState.attempt]);

  function submit() {
    if (form.processing) return;

    setSubmitState({ attempt: submitState.attempt + 1 });
    form.transform((data) => ({
      ...(InvoiceForm.fromPlain(data).toPayload() ?? data),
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
          <Link testId="billing.invoices.new.back" href={indexHref}>
            {t("invoices.back")}
          </Link>
        </div>
      </form>
    </section>
  );
}

function issueMessages(
  issues: InvoiceFormIssue[],
  t: (key: string, options?: Record<string, unknown>) => string,
): Record<string, string> {
  const messages: Record<string, string> = {};
  for (const issue of issues) {
    messages[issue.field] ??= t(ISSUE_KEYS[issue.code]);
  }
  return messages;
}
