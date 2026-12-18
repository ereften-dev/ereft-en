import fs from "node:fs"; import path from "node:path"; import { promisify } from "node:util"; import { execFile } from "node:child_process"; import { pathToFileURL } from "node:url";
const CH = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome"].find((p) => fs.existsSync(p));
const run = promisify(execFile);
export async function shot(html, out, w, h, { transparent = false, tmp }) {
  const f = path.join(tmp, path.basename(out) + ".html"); fs.writeFileSync(f, html);
  await run(CH, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", "--allow-file-access-from-files", `--user-data-dir=${path.join(tmp, "prof-" + path.basename(out))}`, ...(transparent ? ["--default-background-color=00000000"] : []), "--virtual-time-budget=3000", `--window-size=${w},${h}`, `--screenshot=${out}`, pathToFileURL(f).href]);
}
