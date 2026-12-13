import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const inertia = vi.hoisted(() => ({ delete: vi.fn() }));

vi.mock("@inertiajs/react", () => ({
  router: { delete: inertia.delete },
}));

import { useInvoiceDelete } from "./use_invoice_delete";

describe("useInvoiceDelete", () => {
  beforeEach(() => {
    inertia.delete.mockClear();
  });

  it("sends the delete visit with the current form token", () => {
    const { result } = renderHook(() => useInvoiceDelete());

    result.current("/en/billing/invoices/inv_1", "token");

    expect(inertia.delete).toHaveBeenCalledWith("/en/billing/invoices/inv_1", {
      data: { token: "token" },
      preserveScroll: true,
    });
  });
});
