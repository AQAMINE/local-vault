import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import {
  button,
  click,
  createVault,
  exportVault,
  fill,
  importVault,
  MASTER,
  openTab,
  unlock,
} from "./helpers";

/** A film of one blue card with a white line on it, in place of a real camera. */
function writeFilm(): string {
  const [width, height] = [320, 240];
  const luma = Buffer.alloc(width * height, 82);
  luma.fill(235, width * 150, width * 165);
  const chroma = (value: number) => Buffer.alloc((width * height) / 4, value);
  const frame = Buffer.concat([Buffer.from("FRAME\n"), luma, chroma(180), chroma(100)]);
  const file = join(tmpdir(), "local-vault-card.y4m");
  const header = Buffer.from(`YUV4MPEG2 W${width} H${height} F10:1 Ip A1:1 C420mpeg2\n`);
  writeFileSync(file, Buffer.concat([header, frame, frame]));
  return file;
}

test.use({
  launchOptions: {
    args: [
      "--use-fake-device-for-media-stream",
      // The browser of the tests has no window to ask for the camera, so it answers yes by itself.
      "--use-fake-ui-for-media-stream",
      `--use-file-for-fake-video-capture=${writeFilm()}`,
    ],
  },
});

test("takes the color of a card with the camera, and keeps only the color", async ({ page }) => {
  await page.addInitScript(() => {
    const devices = navigator.mediaDevices;
    const open = devices.getUserMedia.bind(devices);
    const tracks: MediaStreamTrack[] = [];
    devices.getUserMedia = async (wanted) => {
      const stream = await open(wanted);
      tracks.push(...stream.getTracks());
      return stream;
    };
    Object.assign(window, { cameraStates: () => tracks.map((track) => track.readyState) });
  });
  const cameraStates = () =>
    page.evaluate(() => (window as unknown as { cameraStates(): string[] }).cameraStates());

  await createVault(page);
  await openTab(page, "Credit cards");
  await click(page, "Add card");
  await fill(page, {
    "Card number": "4111 1111 1111 1111",
    "Name on card": "Amina",
    "Expiration date": "05/31",
  });

  await click(page, "Take the color with the camera");
  await expect(button(page, "Use this color")).toBeEnabled();
  expect(await cameraStates()).toContain("live");
  await click(page, "Use this color");
  await expect.poll(async () => new Set(await cameraStates())).toEqual(new Set(["ended"]));
  const color = await page.getByLabel("Other color").inputValue();
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((at) =>
    parseInt(color.slice(at, at + 2), 16),
  );
  expect(blue).toBeGreaterThan(Math.max(red, green) + 60);
  await click(page, "Add");

  const card = page.getByRole("listitem", { name: "Amina, ending in 1111" });
  await expect(card).toContainText("05/2031");
  await expect(card.locator(`rect[fill="${color}"]`)).toHaveCount(1);

  const file = await exportVault(page);
  await page.reload();
  await importVault(page, file);
  await unlock(page, MASTER);
  await openTab(page, "Credit cards");
  await expect(card.locator(`rect[fill="${color}"]`)).toHaveCount(1);
});
