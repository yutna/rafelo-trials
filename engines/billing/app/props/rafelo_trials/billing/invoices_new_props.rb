# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoicesNewProps < Rafelo::Core::PageProps
      CURRENCY = "THB"

      def envelope
        {
          data: {
            createHref: context.urls.route(:billing, :invoices),
            indexHref: context.urls.route(:billing, :invoices),
            currency: {
              code: CURRENCY,
              exponent: Rafelo::Core::Money.exponent(CURRENCY)
            }
          },
          meta: { formToken: Rafelo::Core::FormToken.issue(session_id: context.session_id) },
          query: {},
          pagination: nil,
          can: {}
        }
      end
    end
  end
end
