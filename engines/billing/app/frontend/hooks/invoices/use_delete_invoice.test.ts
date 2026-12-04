import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const inertia = vi.hoisted(() => ({
  delete: vi.fn(),
  transform: vi.fn(),
}));

vi.mock("@inertiajs/react", () => ({
  useForm: (data: { token: string }) => ({
    data,
    processing: false,
    transform: inertia.transform,
    delete: inertia.delete,
  }),
}));

import { useDeleteInvoice } from "./use_delete_invoice";

beforeEach(() => {
  inertia.delete.mockClear();
  inertia.transform.mockClear();
});

describe("useDeleteInvoice", () => {
  it("reads the current form token at submit time", () => {
    const { result, rerender } = renderHook(({ formToken }) => useDeleteInvoice({ formToken }), {
      initialProps: { formToken: "old-token" },
    });

    act(() => result.current.remove("/en/billing/invoices/inv_1"));

    const first = inertia.transform.mock.calls[0][0] as (data: { token: string }) => {
      token: string;
    };
    expect(first({ token: "stale-token" })).toEqual({ token: "old-token" });
    expect(inertia.delete).toHaveBeenCalledWith("/en/billing/invoices/inv_1", {
      preserveScroll: true,
    });

    inertia.delete.mockClear();
    rerender({ formToken: "new-token" });

    act(() => result.current.remove("/en/billing/invoices/inv_1"));

    const second = inertia.transform.mock.calls[1][0] as (data: { token: string }) => {
      token: string;
    };
    expect(second({ token: "stale-token" })).toEqual({ token: "new-token" });
  });
});
