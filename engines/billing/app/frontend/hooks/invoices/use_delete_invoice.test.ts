import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const inertia = vi.hoisted(() => ({
  delete: vi.fn(),
}));

vi.mock("@inertiajs/react", () => ({
  router: { delete: inertia.delete },
}));

import { useDeleteInvoice } from "./use_delete_invoice";

const query = {
  page: 2,
  perPage: 50,
  sort: "issued_on",
  direction: "desc",
  filters: { status: "draft" },
};

const meta = { formToken: "token-1" };

describe("useDeleteInvoice", () => {
  beforeEach(() => {
    inertia.delete.mockClear();
  });

  it("asks for confirmation before deleting and sends the row's href with the form token", () => {
    const { result } = renderHook(() => useDeleteInvoice({ meta, query }));

    expect(result.current.target.id).toBe("");

    act(() =>
      result.current.requestDelete({
        id: "inv-1",
        number: "INV-1000",
        deleteHref: "/en/billing/invoices/inv-1",
      }),
    );
    expect(result.current.target).toEqual({
      id: "inv-1",
      number: "INV-1000",
      deleteHref: "/en/billing/invoices/inv-1",
    });
    expect(inertia.delete).not.toHaveBeenCalled();

    act(() => result.current.confirmDelete());

    expect(inertia.delete).toHaveBeenCalledWith("/en/billing/invoices/inv-1", {
      data: {
        token: "token-1",
        page: 2,
        perPage: 50,
        sort: "issued_on",
        direction: "desc",
        status: "draft",
      },
      preserveScroll: true,
    });
    expect(result.current.target.id).toBe("");
  });

  it("cancels without sending a request", () => {
    const { result } = renderHook(() => useDeleteInvoice({ meta, query }));

    act(() =>
      result.current.requestDelete({
        id: "inv-1",
        number: "INV-1000",
        deleteHref: "/en/billing/invoices/inv-1",
      }),
    );
    act(() => result.current.cancelDelete());

    expect(result.current.target.id).toBe("");
    expect(inertia.delete).not.toHaveBeenCalled();
  });

  it("does nothing when confirmed with no target", () => {
    const { result } = renderHook(() => useDeleteInvoice({ meta, query }));

    act(() => result.current.confirmDelete());

    expect(inertia.delete).not.toHaveBeenCalled();
  });
});
