import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const inertia = vi.hoisted(() => ({
  delete: vi.fn(),
}));

vi.mock("@inertiajs/react", () => ({
  router: {
    delete: inertia.delete,
  },
}));

import { useDeleteInvoice } from "./use_delete_invoice";

describe("useDeleteInvoice", () => {
  beforeEach(() => {
    inertia.delete.mockClear();
  });

  it("sends one Inertia DELETE with the form token and ignores presses while pending", () => {
    const onFinished = vi.fn();
    const { result } = renderHook(() => useDeleteInvoice());

    act(() =>
      result.current.deleteInvoice(
        "/en/billing/invoices/inv-1?page=2&per_page=25",
        "token-1",
        onFinished,
      ),
    );

    expect(inertia.delete).toHaveBeenCalledWith(
      "/en/billing/invoices/inv-1?page=2&per_page=25",
      expect.objectContaining({
        data: { token: "token-1" },
        preserveScroll: true,
        preserveState: true,
      }),
    );
    expect(result.current.processing).toBe(true);

    act(() => result.current.deleteInvoice("/en/billing/invoices/inv-1", "token-1", onFinished));
    expect(inertia.delete).toHaveBeenCalledTimes(1);
    expect(onFinished).not.toHaveBeenCalled();

    const options = inertia.delete.mock.calls[0]?.[1] as { onFinish?: () => void };
    act(() => options.onFinish?.());

    expect(result.current.processing).toBe(false);
    expect(onFinished).toHaveBeenCalledTimes(1);
  });
});
