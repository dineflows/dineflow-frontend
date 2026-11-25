import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { OrderDetailFull, Receipt } from "@/types/order";
import { ReceiptView } from "./receipt-view";

function makeOrder(overrides: Partial<OrderDetailFull> = {}): OrderDetailFull {
  return {
    id: "o1",
    order_number: "20261122-0007",
    order_type: "dine_in",
    status: "confirmed",
    payment_status: "unpaid",
    table_id: "t1",
    table_number: "T1",
    customer_name: null,
    total: "3622.50",
    paid: "0.00",
    currency: "LKR",
    created_at: "2026-11-22T10:30:00Z",
    branch_id: "b1",
    subtotal: "3150.00",
    discount: "0.00",
    tax: "472.50",
    balance: "3622.50",
    notes: null,
    customer_id: null,
    delivery_address: null,
    confirmed_at: null,
    completed_at: null,
    cancelled_at: null,
    cancel_reason: null,
    history: [],
    tax_lines: [
      {
        name: "VAT",
        rate_percent: "15.00",
        is_inclusive: false,
        amount: "472.50",
      },
    ],
    items: [
      {
        id: "i1",
        menu_item_id: "m1",
        round: 1,
        name: "Chicken Fried Rice",
        variant_name: "Large",
        quantity: 2,
        unit_price: "1400.00",
        line_total: "2800.00",
        notes: "less spicy",
        status: "active",
        voided_reason: null,
        add_ons: [{ add_on_id: "a1", name: "Extra Cheese", price: "150.00" }],
      },
      {
        id: "i2",
        menu_item_id: "m2",
        round: 1,
        name: "Fresh Lime",
        variant_name: null,
        quantity: 1,
        unit_price: "350.00",
        line_total: "350.00",
        notes: null,
        status: "active",
        voided_reason: null,
        add_ons: [],
      },
      {
        id: "i3",
        menu_item_id: "m3",
        round: 1,
        name: "Voided Soup",
        variant_name: null,
        quantity: 1,
        unit_price: "500.00",
        line_total: "500.00",
        notes: null,
        status: "voided",
        voided_reason: "ran out",
        add_ons: [],
      },
    ],
    ...overrides,
  };
}

function makeReceipt(
  overrides: Partial<Receipt> = {},
  order: Partial<OrderDetailFull> = {},
): Receipt {
  return {
    business_name: "Ravi's Kitchen",
    logo_url: null,
    address: "1 Main Street",
    phone: "0112345678",
    branch_name: "Main Branch",
    timezone: "UTC",
    header: "Welcome!",
    footer: "Thank you",
    paper_width: 80,
    show_tax_breakdown: true,
    order: makeOrder(order),
    payments: [],
    refunds: [],
    printed_at: "2026-11-22T10:35:00Z",
    ...overrides,
  };
}

describe("ReceiptView", () => {
  it("is a BILL with the balance due before payment", () => {
    render(<ReceiptView receipt={makeReceipt()} />);
    expect(screen.getByText("BILL")).toBeInTheDocument();
    expect(screen.getByText("Balance due")).toBeInTheDocument();
    expect(screen.getByText("Ravi's Kitchen")).toBeInTheDocument();
    expect(screen.getByText("Welcome!")).toBeInTheDocument();
    expect(screen.getByText("Thank you")).toBeInTheDocument();
  });

  it("lists items with options and leaves voided items out", () => {
    render(<ReceiptView receipt={makeReceipt()} />);
    expect(
      screen.getByText(/Chicken Fried Rice \(Large\)/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Extra Cheese/)).toBeInTheDocument();
    expect(screen.getByText(/less spicy/)).toBeInTheDocument();
    expect(screen.queryByText(/Voided Soup/)).not.toBeInTheDocument();
  });

  it("is a RECEIPT with payment details and change once paid", () => {
    const receipt = makeReceipt(
      {
        payments: [
          {
            id: "p1",
            method: "cash",
            amount: "3622.50",
            tendered: "4000.00",
            change: "377.50",
            reference: null,
            refunded: "0.00",
            created_by: "u",
            created_at: "2026-11-22T10:40:00Z",
          },
        ],
      },
      { payment_status: "paid", paid: "3622.50", balance: "0.00" },
    );
    render(<ReceiptView receipt={receipt} />);
    expect(screen.getByText("RECEIPT")).toBeInTheDocument();
    expect(screen.queryByText("Balance due")).not.toBeInTheDocument();
    expect(screen.getByText("Cash given")).toBeInTheDocument();
    expect(screen.getByText("Change")).toBeInTheDocument();
    expect(screen.getByText(/377\.50/)).toBeInTheDocument();
  });

  it("hides the tax rows when the branch turns the breakdown off", () => {
    const { rerender } = render(<ReceiptView receipt={makeReceipt()} />);
    expect(screen.getByText(/VAT 15\.00%/)).toBeInTheDocument();
    rerender(
      <ReceiptView receipt={makeReceipt({ show_tax_breakdown: false })} />,
    );
    expect(screen.queryByText(/VAT 15\.00%/)).not.toBeInTheDocument();
  });

  it("uses the paper width from the branch settings", () => {
    const { container } = render(
      <ReceiptView receipt={makeReceipt({ paper_width: 58 })} />,
    );
    expect((container.firstChild as HTMLElement).style.width).toBe("58mm");
  });
});
