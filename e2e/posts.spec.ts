import { expect, test } from "@playwright/test";

test("student can create, resolve, and delete a lost item post", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "CampusLost" })).toBeVisible();

  const uniqueTitle = `E2E Water Bottle ${Date.now()}`;
  await page.getByLabel(/Title/i).fill(uniqueTitle);
  await page.getByLabel(/Location/i).fill("Library Floor 2");
  await page.getByRole("button", { name: "Create Post" }).click();

  const card = page.locator("article", { hasText: uniqueTitle });
  await expect(card).toBeVisible();

  await card.getByRole("button", { name: "Mark as Resolved" }).click();
  await expect(card.getByText("Resolved", { exact: true })).toBeVisible();

  await card.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Confirm Delete" }).click();
  await expect(card).toHaveCount(0);
});
