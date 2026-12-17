// Runs after `next build` (static export) to make the `out` folder work
// inside the Android app, where Capacitor serves the files itself.
//
// 1. Next.js bug on Windows: per-segment prefetch files land in nested
//    folders (`scan/__next.scan/__PAGE__.txt`) because of the backslash path
//    separator, while the client router asks for the flat name
//    (`scan/__next.scan.__PAGE__.txt`). Flatten them. No-op on macOS/Linux.
//
// 2. Capacitor answers every extensionless path (`/product`) with the home
//    page's index.html. Navigation inside the app never hits this, but a
//    reload would show Home under another page's URL. So index.html gets a
//    tiny script that sends known routes to their own `.html` file, and every
//    page gets one that tidies `/product.html?…` back to `/product?…` before
//    Next.js starts.
import fs from "node:fs";
import path from "node:path";

const outDir = path.resolve(process.argv[2] ?? "out");
if (!fs.existsSync(path.join(outDir, "index.html"))) {
  console.error(`No export found at ${outDir}. Run next build first.`);
  process.exit(1);
}

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else yield full;
  }
}

function flattenSegments(dir) {
  let moved = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === "_next") continue;
    const full = path.join(dir, entry.name);
    if (entry.name.startsWith("__next.")) {
      for (const file of walk(full)) {
        const rel = path.relative(full, file).split(path.sep).join(".");
        fs.renameSync(file, path.join(dir, `${entry.name}.${rel}`));
        moved++;
      }
      fs.rmSync(full, { recursive: true });
    } else {
      moved += flattenSegments(full);
    }
  }
  return moved;
}

const MARKER = "data-nutrimate-route-fix";

function inject(file, code) {
  const html = fs.readFileSync(file, "utf8");
  if (html.includes(MARKER)) return false;
  const tag = `<script ${MARKER}>${code}</script>`;
  fs.writeFileSync(file, html.replace(/<head>/i, `<head>${tag}`));
  return true;
}

const moved = flattenSegments(outDir);

const pages = [...walk(outDir)]
  .filter((f) => f.endsWith(".html") && !f.includes(`${path.sep}_next${path.sep}`))
  .map((f) => "/" + path.relative(outDir, f).split(path.sep).join("/"));
const routes = pages
  .filter((p) => p !== "/index.html" && p !== "/404.html" && !p.startsWith("/_"))
  .map((p) => p.replace(/(\/index)?\.html$/, ""));

const tidyUrl =
  'var l=location,p=l.pathname;if(/\\.html$/.test(p)){history.replaceState(history.state,"",p.replace(/(\\/index)?\\.html$/,"")+l.search+l.hash)}';
const toRoute =
  `var r=${JSON.stringify(routes)},l=location,p=l.pathname.replace(/\\/+$/,"");` +
  'if(p&&p!=="/index.html"){if(r.indexOf(p)>=0){l.replace(p+".html"+l.search+l.hash)}else{history.replaceState(null,"","/")}}';

let injected = 0;
for (const page of pages) {
  const file = path.join(outDir, page);
  const code = page === "/index.html" ? `(function(){${toRoute}})();` : `(function(){${tidyUrl}})();`;
  if (inject(file, code)) injected++;
}

console.log(`Flattened ${moved} prefetch file(s); added route fix to ${injected} page(s): ${routes.join(" ")}`);
