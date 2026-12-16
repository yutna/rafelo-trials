# frozen_string_literal: true

module RafeloTrials::Billing
  class InvoicesNewProps < Rafelo::Core::PageProps
    def envelope
      money = Rafelo::Core::Money.wire(0, InvoiceForm::CURRENCY)
      {
        data: {
          createHref: context.urls.route(:billing, :invoices),
          indexHref: context.urls.route(:billing, :invoices),
          currency: money[:currency],
          exponent: money[:exponent]
        },
        meta: { formToken: Rafelo::Core::FormToken.issue(session_id: context.session_id) },
        query: {},
        pagination: nil,
        can: {}
      }
    end
  end
end
