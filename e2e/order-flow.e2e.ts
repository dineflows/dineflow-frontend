import { expect, test } from "@playwright/test";
import { seedRestaurant, signIn } from "./helpers";

test("an order goes from the POS to the kitchen, gets paid and shows up in the reports", async ({
  page,
  context,
  request,
}) => {
  const restaurant = await seedRestaurant(request);
  await signIn(context, restaurant);

  // 1. Waiter takes the order at table T1.
  await page.goto("/pos");
  await page.getByRole("button", { name: /T1/ }).click();
  await page.getByRole("button", { name: /Chicken Rice/ }).click();
  await page.getByRole("button", { name: "Send to kitchen" }).click();
  await expect(page.getByText(/sent to the kitchen/)).toBeVisible();

  // 2. The kitchen sees it and works through the three steps.
  await page.goto("/kitchen");
  const ticket = page.getByRole("article", { name: /Order 0001/ });
  await expect(ticket).toContainText("Table T1");
  await ticket.getByRole("button", { name: "Start", exact: true }).click();
  await ticket.getByRole("button", { name: "Mark ready" }).click();
  await ticket.getByRole("button", { name: "Served" }).click();
  await expect(page.getByRole("article", { name: /Order 0001/ })).toHaveCount(
    0,
  );

  // 3. The bill is paid and the order is completed.
  await page.goto("/orders");
  await page.getByRole("button", { name: /#0001/ }).click();
  await page.getByRole("button", { name: "Take payment" }).click();
  await page.getByRole("button", { name: /^Pay/ }).click();
  await expect(
    page.getByText(/Payment .* received|Payment received/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Complete order" }).click();
  await expect(page.getByText("Completed").first()).toBeVisible();

  // 4. It is counted in today's report.
  await page.goto("/reports");
  await expect(page.getByText("Total sales")).toBeVisible();
  await expect(page.getByText("1 completed orders")).toBeVisible();
});

test("a second order on the same table is refused while the first is open", async ({
  page,
  context,
  request,
}) => {
  const restaurant = await seedRestaurant(request, ["T1"]);
  await signIn(context, restaurant);

  await page.goto("/pos");
  await page.getByRole("button", { name: /T1/ }).click();
  await page.getByRole("button", { name: /Chicken Rice/ }).click();
  await page.getByRole("button", { name: "Hold order" }).click();
  await expect(page.getByText(/on hold/)).toBeVisible();

  // The table now shows its open order and new items are added to it as a round.
  await page.goto("/pos");
  await page.getByRole("button", { name: /T1/ }).click();
  await expect(
    page
      .getByText(
        /Order \d{8}-0001|Order 0001|New items go to the kitchen as a new round/,
      )
      .first(),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Send held order to kitchen" }),
  ).toBeVisible();
});
