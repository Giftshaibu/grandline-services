import { test, expect } from "./fixtures";
test("marketplace search and responsive menu", async ({ page }, info) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("data-app-ready", "true");
  await page.getByRole("button", { name: "Open search", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByLabel("What are you looking for?").fill("test search");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Search", exact: true })
    .click();
  await expect(page).toHaveURL(/q=test/);
  await expect(page.locator("html")).toHaveAttribute("data-app-ready", "true");
  if (info.project.name === "mobile") {
    await page.getByRole("button", { name: "Open menu", exact: true }).click();
    await expect(
      page.getByRole("navigation", { name: "Mobile navigation" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).not.toBeVisible();
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
test("shop search persists and unavailable shops omit placeholder sections", async ({
  page,
}) => {
  await page.goto("/shops?q=garage&location=Mzuzu", {
    waitUntil: "domcontentloaded",
  });
  await expect(page.getByLabel("Service or expertise")).toHaveValue("garage");
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByLabel("Location", { exact: true })).toHaveValue(
    "Mzuzu",
  );
  await page.goto("/shops/not-real", { waitUntil: "domcontentloaded" });
  await expect(
    page.getByRole("navigation", { name: "Shop sections" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Spare parts", exact: true }),
  ).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Enquire" })).toHaveCount(0);
  await expect(
    page.getByRole("heading", {
      name: "Listings are temporarily unavailable.",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByRole("form")).toHaveCount(0);
});

test("marketplace page visual and category navigation", async ({
  page,
}, info) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  if (info.project.name === "desktop") {
    const menu = page
      .getByRole("navigation", { name: "Main navigation" })
      .locator("details")
      .first();
    await menu.locator("summary").click();
    await expect(menu.locator(".nav-categories a").first()).toBeVisible();
    await menu.locator(".nav-categories a").first().click();
    await expect(page).toHaveURL(/category=/);
  }
  await page.goto("/shops", { waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("data-app-ready", "true");
  await page.locator("img").evaluateAll((images) =>
    Promise.all(
      images.map((image) =>
        (() => {
          const img = image as HTMLImageElement;
          img.loading = "eager";
          return img.decode().catch(() => {});
        })(),
      ),
    ),
  );
  await page.screenshot({
    path: info.outputPath("journey.png"),
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
