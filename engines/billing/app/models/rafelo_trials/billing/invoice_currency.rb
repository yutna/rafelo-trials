# frozen_string_literal: true

module RafeloTrials
  module Billing
    # The billing invoices are kept in THB upstream; the exponent comes from
    # core's ISO 4217 table (CT-02).
    module InvoiceCurrency
      CODE = "THB"

      def self.exponent
        Rafelo::Core::Money.exponent(CODE)
      end
    end
  end
end
