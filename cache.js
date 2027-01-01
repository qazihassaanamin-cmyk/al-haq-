import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
let assets = readdirSync("dist", { recursive: true })
  .filter((n) => n !== "assets" && n !== "sw.js")
  .map((n) => "/" + n);
const version = createHash("sha256");
for (const a of assets) version.update(readFileSync("dist" + a));
writeFileSync(
  "dist/sw.js",
  `const key="alhaq-${version.digest("hex").slice(0, 16)}", assets=${JSON.stringify([...assets, "/"])};
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(assets))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(x=>x.startsWith('alhaq-')&&x!==key).map(x=>caches.delete(x))))))
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method==='GET'&&u.origin===self.location.origin&&assets.includes(u.pathname)&&!u.search)e.respondWith(caches.open(key).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)))})
`,
);
