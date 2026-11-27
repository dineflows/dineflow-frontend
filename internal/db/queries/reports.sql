-- name: ReportSalesTotals :one
SELECT count(*)::int AS orders,
       COALESCE(sum(subtotal_cents), 0)::bigint AS subtotal_cents,
       COALESCE(sum(discount_cents), 0)::bigint AS discount_cents,
       COALESCE(sum(tax_cents), 0)::bigint AS tax_cents,
       COALESCE(sum(total_cents), 0)::bigint AS total_cents
FROM orders
WHERE branch_id = @branch_id AND status = 'completed'
  AND completed_at >= @from_ts::timestamptz AND completed_at < @to_ts::timestamptz;

-- name: ReportCancelled :one
SELECT count(*)::int AS orders, COALESCE(sum(total_cents), 0)::bigint AS total_cents
FROM orders
WHERE branch_id = @branch_id AND status = 'cancelled'
  AND cancelled_at >= @from_ts::timestamptz AND cancelled_at < @to_ts::timestamptz;

-- name: ReportOpenOrders :one
SELECT count(*)::int FROM orders
WHERE branch_id = @branch_id AND status IN ('pending', 'confirmed', 'preparing', 'ready');

-- name: ReportSalesByType :many
SELECT order_type, count(*)::int AS orders, COALESCE(sum(total_cents), 0)::bigint AS total_cents
FROM orders
WHERE branch_id = @branch_id AND status = 'completed'
  AND completed_at >= @from_ts::timestamptz AND completed_at < @to_ts::timestamptz
GROUP BY order_type
ORDER BY order_type;

-- name: ReportPaymentsByMethod :many
SELECT method, count(*)::int AS payments, COALESCE(sum(amount_cents), 0)::bigint AS amount_cents
FROM payments
WHERE branch_id = @branch_id
  AND created_at >= @from_ts::timestamptz AND created_at < @to_ts::timestamptz
GROUP BY method
ORDER BY method;

-- name: ReportRefunds :one
SELECT count(*)::int AS refunds, COALESCE(sum(r.amount_cents), 0)::bigint AS amount_cents
FROM refunds r
JOIN orders o ON o.id = r.order_id AND o.tenant_id = r.tenant_id
WHERE o.branch_id = @branch_id
  AND r.created_at >= @from_ts::timestamptz AND r.created_at < @to_ts::timestamptz;

-- name: ReportDaily :many
SELECT COALESCE(to_char(completed_at AT TIME ZONE @tz::text, 'YYYY-MM-DD'), '')::text AS day,
       count(*)::int AS orders,
       COALESCE(sum(subtotal_cents), 0)::bigint AS subtotal_cents,
       COALESCE(sum(discount_cents), 0)::bigint AS discount_cents,
       COALESCE(sum(tax_cents), 0)::bigint AS tax_cents,
       COALESCE(sum(total_cents), 0)::bigint AS total_cents
FROM orders
WHERE branch_id = @branch_id AND status = 'completed'
  AND completed_at >= @from_ts::timestamptz AND completed_at < @to_ts::timestamptz
GROUP BY 1
ORDER BY 1;

-- name: ReportHourly :many
SELECT EXTRACT(HOUR FROM completed_at AT TIME ZONE @tz::text)::int AS hour,
       count(*)::int AS orders,
       COALESCE(sum(total_cents), 0)::bigint AS total_cents
FROM orders
WHERE branch_id = @branch_id AND status = 'completed'
  AND completed_at >= @from_ts::timestamptz AND completed_at < @to_ts::timestamptz
GROUP BY 1
ORDER BY 1;

-- name: ReportTopItems :many
SELECT i.menu_item_id,
       max(i.name)::text AS name,
       COALESCE(sum(i.quantity), 0)::bigint AS quantity,
       COALESCE(sum(i.line_total_cents), 0)::bigint AS revenue_cents
FROM order_items i
JOIN orders o ON o.id = i.order_id AND o.tenant_id = i.tenant_id
WHERE o.branch_id = @branch_id AND o.status = 'completed' AND i.status = 'active'
  AND o.completed_at >= @from_ts::timestamptz AND o.completed_at < @to_ts::timestamptz
GROUP BY i.menu_item_id
ORDER BY revenue_cents DESC, name
LIMIT @max_rows::int;

-- name: ReportStaff :many
SELECT u.id AS user_id, u.full_name, count(*)::int AS orders,
       COALESCE(sum(o.total_cents), 0)::bigint AS total_cents
FROM orders o
JOIN users u ON u.id = o.created_by AND u.tenant_id = o.tenant_id
WHERE o.branch_id = @branch_id AND o.status = 'completed'
  AND o.completed_at >= @from_ts::timestamptz AND o.completed_at < @to_ts::timestamptz
GROUP BY u.id, u.full_name
ORDER BY total_cents DESC, u.full_name
LIMIT 20;

-- name: ReportKitchen :one
SELECT count(*)::int AS tickets,
       COALESCE(round(avg(EXTRACT(EPOCH FROM (ready_at - created_at)))), 0)::bigint AS avg_seconds,
       count(*) FILTER (WHERE EXTRACT(EPOCH FROM (ready_at - created_at)) > target_minutes * 60)::int AS late_tickets
FROM kitchen_tickets
WHERE branch_id = @branch_id AND status IN ('ready', 'served') AND ready_at IS NOT NULL
  AND created_at >= @from_ts::timestamptz AND created_at < @to_ts::timestamptz;
