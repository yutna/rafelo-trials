# frozen_string_literal: true

module RafeloTrials::Billing
  class InvoicesNewProps < Rafelo::Core::PageProps
    def envelope
      {
        data: {
          createHref: context.urls.route(:billing, :invoices),
          indexHref: context.urls.route(:billing, :invoices)
        },
        meta: { formToken: Rafelo::Core::FormToken.issue(session_id: context.session_id) },
        query: {},
        pagination: nil,
        can: {}
      }
    end
  end
end
