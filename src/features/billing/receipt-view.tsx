import { AuthImage } from "@/components/auth-image";
import { formatDateTime } from "@/lib/datetime";
import { formatPlain, toCents } from "@/lib/money";
import type { Receipt } from "@/types/order";
import { METHOD_LABEL } from "./methods";

function Line({
  left,
  right,
  bold,
}: {
  left: React.ReactNode;
  right?: React.ReactNode;
  bold?: boolean;
}) {
  return (
    <div className={`flex justify-between gap-2 ${bold ? "font-bold" : ""}`}>
      <span>{left}</span>
      {right !== undefined && <span className="shrink-0">{right}</span>}
    </div>
  );
}

const Rule = () => (
  <hr className="my-1.5 border-t border-dashed border-black" />
);

/** The bill before payment, the receipt after it. Sized for 58 mm or 80 mm thermal paper. */
export function ReceiptView({ receipt }: { receipt: Receipt }) {
  const o = receipt.order;
  const paid = o.payment_status === "paid";
  const items = o.items.filter((i) => i.status === "active");
  const balance = toCents(o.balance) ?? 0;

  return (
    <div
      className="bg-white p-3 font-mono text-[11px] leading-snug text-black"
      style={{ width: receipt.paper_width === 58 ? "58mm" : "80mm" }}
    >
      <div className="space-y-0.5 text-center">
        <AuthImage
          src={receipt.logo_url}
          alt=""
          className="mx-auto mb-1 max-h-12"
          fallback={null}
        />
        <p className="text-sm font-bold uppercase">{receipt.business_name}</p>
        {receipt.header && (
          <p className="whitespace-pre-wrap">{receipt.header}</p>
        )}
        <p>{receipt.branch_name}</p>
        {receipt.address && (
          <p className="whitespace-pre-wrap">{receipt.address}</p>
        )}
        {receipt.phone && <p>{receipt.phone}</p>}
      </div>

      <Rule />
      <p className="text-center text-sm font-bold">
        {paid ? "RECEIPT" : "BILL"}
      </p>
      <Line
        left={`Order #${o.order_number}`}
        right={
          o.order_type === "dine_in"
            ? `Table ${o.table_number ?? "-"}`
            : "Delivery"
        }
      />
      <p>{formatDateTime(o.created_at, receipt.timezone)}</p>
      {o.order_type === "delivery" && o.customer_name && (
        <p>{o.customer_name}</p>
      )}
      <Rule />

      {items.map((i) => (
        <div key={i.id} className="mb-1">
          <Line
            left={
              <>
                {i.quantity} × {i.name}
                {i.variant_name ? ` (${i.variant_name})` : ""}
              </>
            }
            right={formatPlain(i.line_total)}
          />
          {i.add_ons.map((a) => (
            <p key={a.add_on_id} className="pl-3">
              + {a.name}
            </p>
          ))}
          {i.notes && <p className="pl-3 italic">“{i.notes}”</p>}
        </div>
      ))}

      <Rule />
      <Line left="Subtotal" right={formatPlain(o.subtotal)} />
      {Number(o.discount) > 0 && (
        <Line left="Discount" right={`-${formatPlain(o.discount)}`} />
      )}
      {receipt.show_tax_breakdown &&
        o.tax_lines.map((t) => (
          <Line
            key={t.name}
            left={`${t.name} ${t.rate_percent}%${t.is_inclusive ? " (incl.)" : ""}`}
            right={formatPlain(t.amount)}
          />
        ))}
      <Line left={`TOTAL ${o.currency}`} right={formatPlain(o.total)} bold />

      {(receipt.payments.length > 0 || receipt.refunds.length > 0) && <Rule />}
      {receipt.payments.map((p) => (
        <div key={p.id}>
          <Line left={METHOD_LABEL[p.method]} right={formatPlain(p.amount)} />
          {p.method === "cash" && Number(p.change) > 0 && (
            <>
              <Line
                left="  Cash given"
                right={formatPlain(p.tendered ?? p.amount)}
              />
              <Line left="  Change" right={formatPlain(p.change)} />
            </>
          )}
          {p.reference && <p className="pl-3">Ref: {p.reference}</p>}
        </div>
      ))}
      {receipt.refunds.map((r) => (
        <Line key={r.id} left="Refund" right={`-${formatPlain(r.amount)}`} />
      ))}

      {receipt.payments.length > 0 && (
        <Line left="Paid" right={formatPlain(o.paid)} />
      )}
      {balance > 0 && (
        <Line left="Balance due" right={formatPlain(o.balance)} bold />
      )}

      {receipt.footer && (
        <>
          <Rule />
          <p className="whitespace-pre-wrap text-center">{receipt.footer}</p>
        </>
      )}
    </div>
  );
}
