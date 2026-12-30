import { test, expect } from "./fixtures";
test.use({
  baseURL: `http://127.0.0.1:${process.env.PLAYWRIGHT_APPLICATION_PORT ?? "4401"}`,
});
const photo = {
  name: "test-photo.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    "base64",
  ),
};

for (const [type, category, premises] of [
  ["Physical Automotive Shop", "General mechanics", true],
  ["Online Seller", "Oils & lubricants", false],
  ["Individual Service Provider", "Chauffeur & driver services", false],
  ["Automotive Service Business / Garage", "Garages", true],
] as const)
  test("three-step listing: " + type, async ({ page }, info) => {
    const writes: string[] = [];
    page.on("request", (r) => {
      if (["POST", "PUT", "PATCH", "DELETE"].includes(r.method()))
        writes.push(r.url());
    });
    const shop = type === "Physical Automotive Shop";
    const capture = async (step: number) => {
      for (const width of info.project.name === "mobile"
        ? [360, 390]
        : [1280]) {
        await page.setViewportSize({ width, height: 844 });
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        await page.evaluate(() =>
          window.scrollTo({ top: 0, behavior: "instant" }),
        );
        const progress = page
          .getByRole("navigation", { name: "Listing progress" })
          .locator("ol");
        expect(
          await progress.evaluate((el) => el.scrollWidth <= el.clientWidth),
        ).toBe(true);
        if (shop)
          await page.screenshot({
            path:
              "../.grandline-implementation-buffer/listing-evidence/" +
              width +
              "-step-" +
              step +
              ".png",
            fullPage: true,
            scale: "css",
          });
      }
    };
    await page.goto("/list-your-business", { waitUntil: "domcontentloaded" });
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    await button("Continue").click();
    await expect(page.getByLabel("Business or provider name")).toBeFocused();
    if (premises) {
      await page.getByLabel("Do customers visit").selectOption("yes");
      await expect(page.getByLabel("Street address (optional)")).toBeVisible();
      await page.getByRole("combobox", { name: "Region", exact: true }).selectOption("Central");
    } else await expect(page.getByLabel("Street address")).toHaveCount(0);
    await page.getByLabel("Business or provider name").fill("Example business");
    await page
      .getByLabel("Business description")
      .fill("Local automotive business in Malawi");
    await page.getByLabel("City or district").fill("Lilongwe");
    await page.getByLabel("Operating areas").fill("Lilongwe");
    await page.getByLabel("Contact name", { exact: true }).fill("Applicant");
    await page.getByLabel("Phone", { exact: true }).fill("+265991234567");
    if (shop) {
      await page.getByLabel("Add opening hours").check();
      await page.getByLabel("Monday open", { exact: true }).check();
      await page.getByLabel("Monday opens").fill("08:00");
      await page.getByLabel("Monday closes").fill("17:00");
      await expect(page.getByText("Please stay on this page until your photos finish uploading.")).toBeVisible();
      await page.getByLabel("Choose photos").setInputFiles(photo);
    }
    await capture(1);
    await button("Continue").click();
    await page.getByRole("radio", { name: new RegExp(type) }).check();
    await page.getByRole("checkbox", { name: category, exact: true }).check();
    if (shop) {
      await page
        .getByRole("checkbox", { name: "Spare parts & accessories" })
        .check();
      const price = page.getByLabel("General mechanics from MK");
      await price.fill("-1");
      await button("Review").click();
      await expect(price).toBeFocused();
      await price.fill("25000");
    }
    await capture(2);
    await button("Review").click();
    await expect(page.getByText("Fee guidance")).toBeVisible();
    if (!shop) await expect(page.getByText(/Closed/)).toHaveCount(0);
    else {
      await expect(
        page.getByRole("img", { name: /Selected photo 1/ }),
      ).toBeVisible();
      await button("Remove photo 1").click();
      await expect(
        page.getByRole("img", { name: /Selected photo 1/ }),
      ).toHaveCount(0);
    }
    await capture(3);
    await button("Back").click();
    await expect(
      page.getByRole("checkbox", { name: category, exact: true }),
    ).toBeChecked();
    await button("Review").click();
    await page
      .getByRole("button", { name: /Edit business information/i })
      .click();
    await page.getByLabel("Business or provider name").fill("Edited business");
    await button("Return to review").click();
    await expect(
      page.getByText("Edited business", { exact: true }),
    ).toBeVisible();
    await expect(button("Submit Business Listing")).toHaveCount(0);
    expect(writes).toEqual([]);
    expect(
      await page.evaluate(() =>
        JSON.stringify({ ...localStorage, ...sessionStorage }),
      ),
    ).not.toContain("Edited business");
    page.once("dialog", (dialog) => void dialog.accept());
    await button("Clear form").click();
    await expect(page.getByLabel("Business or provider name")).toHaveValue("");
  });
test("application is disabled without JavaScript and mobile navigation links to it", async ({
  browser,
  page,
}, info) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const noJs = await context.newPage();
  await noJs.goto("/list-your-business", { waitUntil: "domcontentloaded" });
  await expect(noJs.getByLabel("Business or provider name")).toBeDisabled();
  await expect(
    noJs.getByRole("button", { name: "Continue", exact: true }),
  ).toBeDisabled();
  await context.close();
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("data-app-ready", "true");
  if (info.project.name === "mobile") {
    await page.getByRole("button", { name: "Open menu", exact: true }).click();
    await page
      .getByRole("navigation", { name: "Mobile navigation" })
      .getByRole("link", { name: /Get listed/ })
      .click();
  } else
    await page
      .locator("header")
      .getByRole("link", { name: "Get listed", exact: true })
      .click();
  await expect(page).toHaveURL(/list-your-business/);
});

test("page exit clears the temporary application draft", async ({ page }) => {
  await page.goto("/list-your-business", { waitUntil: "domcontentloaded" });
  const name = page.getByLabel("Business or provider name");
  await expect(
    page.getByRole("button", { name: "Continue", exact: true }),
  ).toBeEnabled();
  await name.fill("Temporary private draft");
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  await expect(name).toHaveValue("");
});
