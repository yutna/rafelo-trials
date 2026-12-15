# frozen_string_literal: true

module RafeloTrials::Billing
  class InvoicesIndexProps < Rafelo::Core::PageProps
      def initialize(context:, items:, total:, query:)
      super(context: context)
      @items = Array(items).map do |row|
        {
          "id" => row.id.to_s,
          "label" => row.name.to_s,
          "showHref" => nil,
          "editHref" => nil
        }
      end
      @total = total.to_i
      @query = query
    end

    def envelope
      {
        data: {
          items: @items,
          indexHref: context.urls.route(:billing, :invoices),
          newHref: nil
        },
        meta: {},
        query: {},
        pagination: {
          kind: "offset",
          page: @query.page,
          perPage: @query.per_page,
          total: @total,
          pageCount: @total.zero? ? 0 : (@total.to_f / @query.per_page).ceil
        },
        can: {}
      }
    end
  end
end
