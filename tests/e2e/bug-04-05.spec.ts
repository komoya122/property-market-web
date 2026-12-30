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

async function assertNavbarDoesNotOverlapSidebar(page: Page, routeLabel: string) {
  const sidebar = page.locator('[data-name="Sidebar"]').first();
  const navbar = page.locator('[data-name="Global Control Bar"]').first();
  const searchBar = page.locator('[data-name="Search Bar"]').first();

  await expect(sidebar).toBeVisible({ timeout: 15_000 });
  await expect(navbar).toBeVisible({ timeout: 15_000 });
  await expect(searchBar).toBeVisible({ timeout: 15_000 });

  const sidebarBox = await sidebar.boundingBox();
  const navbarBox = await navbar.boundingBox();
  const searchBox = await searchBar.boundingBox();

  expect(sidebarBox, `${routeLabel}: sidebar box`).not.toBeNull();
  expect(navbarBox, `${routeLabel}: navbar box`).not.toBeNull();
  expect(searchBox, `${routeLabel}: search box`).not.toBeNull();

  // Control bar and its children must not overlap the left sidebar
  expect(navbarBox!.x, `${routeLabel}: navbar.x >= sidebar.right`).toBeGreaterThanOrEqual(
    sidebarBox!.x + sidebarBox!.width - 1,
  );
  expect(searchBox!.x, `${routeLabel}: searchBar.x >= navbar.x`).toBeGreaterThanOrEqual(
    navbarBox!.x - 1,
  );
  expect(searchBox!.x, `${routeLabel}: searchBar.x >= sidebar.right`).toBeGreaterThanOrEqual(
    sidebarBox!.x + sidebarBox!.width - 1,
  );
  expect(
    searchBox!.x + searchBox!.width,
    `${routeLabel}: searchBar right edge within 375px viewport`,
  ).toBeLessThanOrEqual(376);

  const stateDropdown = page.locator('[data-node-id="116:28"]').first();
  if (await stateDropdown.isVisible()) {
    const stateBox = await stateDropdown.boundingBox();
    expect(stateBox, `${routeLabel}: stateDropdown box`).not.toBeNull();
    expect(stateBox!.x, `${routeLabel}: stateDropdown.x >= navbar.x`).toBeGreaterThanOrEqual(
      navbarBox!.x - 1,
    );
    expect(
      stateBox!.x,
      `${routeLabel}: stateDropdown.x >= sidebar.right`,
    ).toBeGreaterThanOrEqual(sidebarBox!.x + sidebarBox!.width - 1);
    expect(
      stateBox!.x + stateBox!.width,
      `${routeLabel}: stateDropdown right edge within 375px viewport`,
    ).toBeLessThanOrEqual(376);
  }
}

test.describe("BUG-04 & BUG-05 Verification", () => {
  test("BUG-04: Crime rate breakdown shows real non-zero values and distinct state totals", async ({
    page,
  }) => {
    await loginAsAdmin(page);

    // 1. Bondi Beach (10463, NSW)
    await page.goto("/suburbs/10463?type=houses&year=2026");
    const crimeCard = page.locator('[data-node-id="815:28548"]');
    await expect(crimeCard).toBeVisible({ timeout: 15_000 });

    const bondiHeaderTotal = await crimeCard.locator("strong").first().innerText();
    const bondiText = await crimeCard.innerText();
    expect(bondiText).toContain("Crime rate per 1,000");
    expect(bondiText).toContain("vs NSW");
    // Breakdown values must NOT all be 0.0
    const bondiValues = await crimeCard
      .locator("strong")
      .allInnerTexts()
      .then((arr) => arr.slice(1).map((v) => parseFloat(v)));
    expect(bondiValues.length).toBe(6);
    expect(bondiValues.filter((v) => v > 0).length).toBeGreaterThanOrEqual(5);

    await crimeCard.screenshot({ path: `${SCREENSHOT_DIR}/bug04-bondi-crime.png` });

    // 2. Alphington (20034, VIC)
    await page.goto("/suburbs/20034?type=houses&year=2026");
    await expect(crimeCard).toBeVisible({ timeout: 15_000 });

    const alphaHeaderTotal = await crimeCard.locator("strong").first().innerText();
    const alphaText = await crimeCard.innerText();
    expect(alphaText).toContain("vs VIC");
    expect(alphaHeaderTotal).not.toBe(bondiHeaderTotal);

    const alphaValues = await crimeCard
      .locator("strong")
      .allInnerTexts()
      .then((arr) => arr.slice(1).map((v) => parseFloat(v)));
    expect(alphaValues.length).toBe(6);
    expect(alphaValues.filter((v) => v > 0).length).toBeGreaterThanOrEqual(4);

    await crimeCard.screenshot({ path: `${SCREENSHOT_DIR}/bug04-alphington-crime.png` });
  });

  test("BUG-05: Mobile 375x812 Control Bar, View on map button, and Profile email layout", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await loginAsAdmin(page);

    // 1. /market
    await page.goto("/market");
    await assertNavbarDoesNotOverlapSidebar(page, "/market");
    await page.screenshot({ path: `${SCREENSHOT_DIR}/bug05-market-375.png` });

    // 2. /suburbs/10463
    await page.goto("/suburbs/10463?type=houses&year=2026");
    await assertNavbarDoesNotOverlapSidebar(page, "/suburbs/10463");

    const viewOnMapBtn = page.getByRole("button", { name: "View on map" });
    await expect(viewOnMapBtn).toBeVisible({ timeout: 15_000 });
    const btnMetrics = await viewOnMapBtn.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return {
        height: rect.height,
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
        right: rect.right,
      };
    });
    expect(btnMetrics.height, "View on map stays single-line (~34px)").toBeLessThanOrEqual(40);
    expect(btnMetrics.scrollHeight, "View on map text stays inside button border").toBeLessThanOrEqual(
      btnMetrics.clientHeight + 2,
    );
    expect(btnMetrics.right, "View on map stays within 375px viewport").toBeLessThanOrEqual(376);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/bug05-suburb-375.png` });

    // 3. /profile
    await page.goto("/profile");
    await assertNavbarDoesNotOverlapSidebar(page, "/profile");

    const accountCard = page.locator('[data-node-id="1309:18716"]');
    await expect(accountCard).toBeVisible({ timeout: 15_000 });
    const emailSpan = accountCard.locator("span[title]").first();
    await expect(emailSpan).toBeVisible();
    const emailBox = await emailSpan.boundingBox();
    const cardBox = await accountCard.boundingBox();
    expect(emailBox).not.toBeNull();
    expect(cardBox).not.toBeNull();
    // Single-line email (not awkwardly wrapped mid-domain) and inside card
    expect(emailBox!.height, "Email stays on single line").toBeLessThanOrEqual(24);
    expect(emailBox!.x + emailBox!.width).toBeLessThanOrEqual(cardBox!.x + cardBox!.width + 1);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/bug05-profile-375.png` });
  });
});
