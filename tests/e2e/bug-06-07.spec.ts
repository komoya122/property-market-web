import { test, expect, type Page } from "@playwright/test";

const SCREENSHOT_DIR =
  "/home/komoyama/.gemini/antigravity/brain/3eee19cd-a6a2-458f-a3dc-4f17dc5904c4/scratch";

async function loginAsAdmin(page: Page) {
  await page.goto("/login");
  await page.fill('input[name="identifier"], input[type="text"], input[type="email"]', "admin");
  await page.fill('input[name="password"], input[type="password"]', "Admin12345!");
  await Promise.all([
    page.waitForURL(/\/(market|admin|profile|suburbs)/, { timeout: 15_000 }),
    page.click('button[type="submit"]'),
  ]);
}

test.describe("BUG-06 & BUG-07 Verification", () => {
  test("BUG-06: Strict filter ($0.5m, IRSAD 10, NSW) shows empty state and No Matches notice (not Not Published)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await loginAsAdmin(page);
    await page.goto("/market");

    // Wait for leaderboard data to load
    await expect(page.locator('[data-node-id="366:21654"]')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/Suburbs covered/i)).toBeVisible({ timeout: 15_000 });

    // Open Filters popover
    await page.locator('[data-node-id="366:21654"]').click();
    const filterPopover = page.locator("#quality-risk-filter");
    await expect(filterPopover).toBeVisible();

    // Select State = New South Wales inside Filters
    await filterPopover.locator('[data-node-id="599:41722"] button').first().click();
    await filterPopover.getByRole("option", { name: "New South Wales" }).click();

    // Slide Max Median Price to 0.5 and IRSAD to 10
    await filterPopover.getByLabel("Max Median Price").fill("0.5");
    await filterPopover.getByLabel("IRSAD").fill("10");

    // Click Apply
    await filterPopover.getByRole("button", { name: "Apply" }).click();
    await expect(filterPopover).toBeHidden();

    // Map notice must say "No Matches" (NOT "Not Published")
    const mapNotice = page.locator('[role="note"]');
    await expect(mapNotice).toBeVisible({ timeout: 15_000 });
    const noticeText = await mapNotice.innerText();
    expect(noticeText).toContain("No Matches");
    expect(noticeText).not.toContain("Not Published");

    // Leaderboard table must show empty state (0 suburb rows with "—")
    await expect(page.getByText(/No suburbs match|No matching|Reset/i).first()).toBeVisible({
      timeout: 10_000,
    });
    const tableBodyRows = await page.locator("tbody tr").count();
    expect(tableBodyRows).toBe(0);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/bug06-strict-filter.png` });
  });

  test("BUG-07: Autocomplete closes after selection, detail card does not cover LOCATOR, and reset to All Australia syncs KPIs", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await loginAsAdmin(page);
    await page.goto("/market");

    const searchInput = page.getByRole("combobox", { name: "Search suburb" });
    await expect(searchInput).toBeVisible({ timeout: 15_000 });

    // 1. Type "Bondi" and select "Bondi Beach, NSW"
    await searchInput.fill("Bondi");
    const suggestionsListbox = page.locator("#suburb-search-suggestions");
    await expect(suggestionsListbox).toBeVisible({ timeout: 10_000 });
    await suggestionsListbox.getByRole("option", { name: /Bondi Beach, NSW/i }).first().click();

    // Autocomplete dropdown must stay closed even after the 180ms debounce window
    await page.waitForTimeout(400);
    await expect(suggestionsListbox).toBeHidden();

    // 2. Suburb detail card must NOT cover LOCATOR: NSW REGION widget
    const detailCard = page.locator('[data-name="detail"]');
    const locatorWidget = page.locator('aside[aria-label*="Locator: NSW region"]');
    await expect(detailCard).toBeVisible({ timeout: 15_000 });
    await expect(locatorWidget).toBeVisible({ timeout: 15_000 });

    const cardBox = await detailCard.boundingBox();
    const locatorBox = await locatorWidget.boundingBox();
    expect(cardBox).not.toBeNull();
    expect(locatorBox).not.toBeNull();

    const horizontalOverlap =
      cardBox!.x < locatorBox!.x + locatorBox!.width &&
      cardBox!.x + cardBox!.width > locatorBox!.x;
    const verticalOverlap =
      cardBox!.y < locatorBox!.y + locatorBox!.height &&
      cardBox!.y + cardBox!.height > locatorBox!.y;
    expect(horizontalOverlap && verticalOverlap, "Detail card must not overlap LOCATOR").toBe(false);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/bug07-bondi-locator.png` });

    // 3. Reset State dropdown to All Australia -> Search input clears & KPIs resync to national
    await page.locator('[data-node-id="116:28"] button').first().click();
    await page.getByRole("option", { name: "All Australia" }).click();

    await expect(searchInput).toHaveValue("");
    await expect(detailCard).toBeHidden();

    // KPI "Suburbs covered" should no longer be stuck at "1 of ..."
    await page.waitForTimeout(500);
    const bodyText = await page.locator("body").innerText();
    expect(bodyText).not.toMatch(/\b1\s+of\s+\d/i);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/bug07-reset-national.png` });
  });
});
