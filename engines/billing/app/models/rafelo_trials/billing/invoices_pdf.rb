# frozen_string_literal: true

module RafeloTrials
  module Billing
    # Renders the invoice list as a self-contained PDF without an external PDF
    # library. The title sits at the top and the invoice total at the bottom of
    # the last page (BE-18, FE-20).
    class InvoicesPdf
      PAGE_WIDTH = 595
      PAGE_HEIGHT = 842
      MARGIN = 50
      TITLE_Y = 790
      HEADER_Y = 758
      ROWS_TOP = 732
      ROW_STEP = 15
      ROWS_PER_PAGE = 40
      TOTAL_Y = 70

      def self.render(invoices, locale: I18n.locale)
        new(invoices, locale: locale).render
      end

      def initialize(invoices, locale:)
        @invoices = Array(invoices)
        @locale = locale
      end

      def render
        rows = @invoices.map { |invoice| row_text(invoice) }
        pages = rows.each_slice(ROWS_PER_PAGE).to_a
        pages = [ [] ] if pages.empty?
        serialize(build_objects(pages))
      end

      private

      def build_objects(pages)
        page_numbers = pages.each_index.map { |index| 5 + (index * 2) }
        objects = [
          "<< /Type /Catalog /Pages 2 0 R >>",
          "<< /Type /Pages /Kids [ #{page_numbers.map { |number| "#{number} 0 R" }.join(" ")} ] " \
            "/Count #{pages.length} >>",
          "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
          "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"
        ]
        pages.each_with_index do |page_rows, index|
          content_number = 6 + (index * 2)
          objects << "<< /Type /Page /Parent 2 0 R /MediaBox [ 0 0 #{PAGE_WIDTH} #{PAGE_HEIGHT} ] " \
                     "/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> " \
                     "/Contents #{content_number} 0 R >>"
          stream = page_stream(page_rows, index == pages.length - 1)
          objects << "<< /Length #{stream.bytesize} >>\nstream\n#{stream}endstream"
        end
        objects
      end

      def page_stream(rows, last_page)
        commands = [ text_command("F2", 18, MARGIN, TITLE_Y, title) ]
        commands << text_command("F1", 9, MARGIN, HEADER_Y, header_text)
        rows.each_with_index do |row, index|
          commands << text_command("F1", 9, MARGIN, ROWS_TOP - (index * ROW_STEP), row)
        end
        commands << text_command("F2", 12, MARGIN, TOTAL_Y, total_text) if last_page
        "#{commands.join("\n")}\n"
      end

      def row_text(invoice)
        [
          invoice.number,
          status_label(invoice.status),
          Rafelo::Core::DateFormatter.format(invoice.issued_on, locale: @locale),
          format_money(invoice.total_minor, invoice.currency)
        ].join("  |  ")
      end

      def header_text
        [
          I18n.t("billing.invoices.columns.number", locale: @locale),
          I18n.t("billing.invoices.columns.status", locale: @locale),
          I18n.t("billing.invoices.columns.issued_on", locale: @locale),
          I18n.t("billing.invoices.columns.total", locale: @locale)
        ].join("  |  ")
      end

      def title
        I18n.t("billing.invoices.title", locale: @locale)
      end

      def status_label(status)
        I18n.t("billing.invoices.statuses.#{status}", locale: @locale, default: status)
      end

      def total_text
        totals = Hash.new(0)
        @invoices.each { |invoice| totals[invoice.currency.to_s.upcase] += invoice.total_minor.to_i }
        amounts = totals.map { |currency, minor| format_money(minor, currency) }
        label = I18n.t("billing.invoices.total", locale: @locale)
        "#{label}: #{amounts.empty? ? "0.00" : amounts.join(" / ")}"
      end

      def format_money(minor, currency)
        exponent = Rafelo::Core::Money.exponent(currency)
        amount = minor.to_i
        sign = amount.negative? ? "-" : ""
        whole, fraction = amount.abs.divmod(10**exponent)
        whole_text = whole.to_s.reverse.scan(/\d{1,3}/).join(",").reverse
        fraction_text = exponent.positive? ? ".#{fraction.to_s.rjust(exponent, "0")}" : ""
        "#{sign}#{whole_text}#{fraction_text} #{currency.to_s.upcase}"
      end

      def text_command(font, size, x, y, value)
        "BT /#{font} #{size} Tf #{x} #{y} Td (#{escape_text(value)}) Tj ET"
      end

      # The built-in PDF fonts cover WinAnsi; keep printable ASCII and replace
      # other characters so the file stays well-formed without an embedded font.
      def escape_text(value)
        value.to_s.encode("UTF-8", invalid: :replace, undef: :replace).each_char.map do |char|
          code = char.ord
          if [ 40, 41, 92 ].include?(code)
            "\\#{char}"
          elsif code.between?(32, 126)
            char
          else
            "?"
          end
        end.join
      end

      def serialize(objects)
        pdf = String.new(encoding: Encoding::BINARY)
        pdf << "%PDF-1.4\n"
        offsets = []
        objects.each_with_index do |body, index|
          offsets << pdf.bytesize
          pdf << "#{index + 1} 0 obj\n".b
          pdf << body.b
          pdf << "\nendobj\n".b
        end
        xref_offset = pdf.bytesize
        pdf << "xref\n0 #{objects.length + 1}\n".b
        pdf << "0000000000 65535 f \n".b
        offsets.each { |offset| pdf << format("%010d 00000 n \n", offset).b }
        pdf << "trailer\n<< /Size #{objects.length + 1} /Root 1 0 R >>\n".b
        pdf << "startxref\n#{xref_offset}\n%%EOF\n".b
        pdf
      end
    end
  end
end
