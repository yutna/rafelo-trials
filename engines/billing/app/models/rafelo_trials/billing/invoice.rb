# frozen_string_literal: true

module RafeloTrials::Billing
  Invoice = Data.define(
    :id, :number, :customer_name, :customer_email, :status, :total_minor, :currency, :issued_on
  )

  InvoicesPage = Data.define(:items, :total)
end
