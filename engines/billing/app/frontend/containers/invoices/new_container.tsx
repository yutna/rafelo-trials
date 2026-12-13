import type { InvoiceFormPlain } from "@billing/forms/invoices/invoice_form.types";
import type { Href } from "@design_system/safe_url";

import { InvoiceFormFields, issueMessageKey } from "@billing/components/invoices/form";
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
  indexHref: Href;
  meta: { formToken: string };
  errors: Record<string, string>;
};

export function InvoicesNewContainer({ createHref, indexHref, meta, errors }: Props) {
  const t = useBillingTranslation();
  const form = useForm<InvoiceFormPlain>(InvoiceForm.blank().toPlain());
  const formRef = useRef<HTMLFormElement>(null);
  const formErrors: Record<string, string> = { ...errors, ...form.errors };
  const errorSignature = JSON.stringify(formErrors);
  const [submitState, setSubmitState] = useUiState({
    attempt: Object.keys(errors).length > 0 ? 1 : 0,
  });
  const draft = InvoiceForm.fromPlain(form.data);
  const issues = draft.issues();
  const payload = draft.toPayload();

  useEffect(() => {
    if (submitState.attempt === 0) return;
    if (errorSignature !== "{}" || issues.length > 0) {
      focusFirstError(formRef.current ?? undefined);
    }
  }, [errorSignature, issues.length, submitState.attempt]);

  const issueErrors =
    submitState.attempt > 0
      ? Object.fromEntries(issues.map((issue) => [issue.field, t(issueMessageKey(issue))]))
      : {};
  const visibleErrors: Record<string, string> = { ...issueErrors, ...formErrors };

  function submit() {
    if (form.processing) return;

    setSubmitState({ attempt: submitState.attempt + 1 });
    if (payload === null) return;

    form.transform(() => ({ ...payload, token: meta.formToken }));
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
          baseError={visibleErrors.base}
          errors={visibleErrors}
          onCustomerNameChange={(value) => form.setData("customerName", value)}
          onStatusChange={(value) => form.setData("status", value)}
          onTotalChange={(value) => form.setData("total", value)}
        />
        <div className="flex items-center gap-4">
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
