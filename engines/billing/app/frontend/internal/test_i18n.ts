// TS-04: role queries take their accessible names from this table.
const EN = {
  "invoices.customer": "Customer",
  "invoices.issued_on": "Issue date",
  "invoices.number": "Number",
  "invoices.status": "Status",
  "invoices.status.draft": "Draft",
  "invoices.status.paid": "Paid",
  "invoices.total": "Total",
} as const;

type TestNameKey = keyof typeof EN;

const TH: Partial<Record<TestNameKey, string>> = {
  "invoices.customer": "ลูกค้า",
  "invoices.issued_on": "วันที่ออก",
  "invoices.number": "เลขที่",
  "invoices.status": "สถานะ",
  "invoices.status.draft": "ร่าง",
  "invoices.status.paid": "ชำระแล้ว",
  "invoices.total": "ยอดรวม",
};

export function i18nName(key: TestNameKey, locale: "en" | "th" = "en"): string {
  return (locale === "th" ? TH[key] : undefined) ?? EN[key];
}
