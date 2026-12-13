import type { InvoiceFormPlain } from "@billing/forms/invoices/invoice_form.types";
import type { Href } from "@design_system/safe_url";

import { InvoiceForm } from "@billing/forms/invoices/invoice_form";
import { useUiState } from "@core/lib/use_ui_state";
import { focusFirstError } from "@design_system/focus_first_error";
import { useForm } from "@inertiajs/react";
import { useEffect, useRef } from "react";

type Options = {
  action: Href;
  meta: { formToken: string };
  errors: Record<string, string>;
};

export function useInvoiceForm({ action, meta, errors }: Options) {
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

  function submit() {
    if (form.processing) return;

    setSubmitState({ attempt: submitState.attempt + 1 });
    if (payload === null) return;

    form.transform(() => ({ ...payload, token: meta.formToken }));
    form.post(action, {
      onError: () => setTimeout(() => focusFirstError(formRef.current ?? undefined), 0),
    });
  }

  return { form, formRef, issues, showIssues: submitState.attempt > 0, submit };
}
