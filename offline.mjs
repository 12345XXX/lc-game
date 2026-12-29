import { join } from "node:path";
// Serve a build directly to the test page via interception. No listening port.
export async function offline(page) {
  await page.route("**/*", (route) => {
    const { pathname, origin } = new URL(route.request().url());
    if (
      origin !== "https://kart.invalid" ||
      !(pathname === "/" || /^\/assets\/[\w.-]+$/.test(pathname))
    )
      return route.abort();
    return route.fulfill({
      path: join("dist", pathname === "/" ? "index.html" : pathname),
    });
  });
}
