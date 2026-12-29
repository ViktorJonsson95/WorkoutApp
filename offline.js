import { readdirSync, writeFileSync } from "node:fs";
const assets = [
  "./",
  "./manifest.webmanifest",
  "./icon.svg",
  ...readdirSync("dist/assets").map((s) => "./assets/" + s),
];
writeFileSync(
  "dist/sw.js",
  `
const prefix = 'minutes:' + self.registration.scope + ':'
const key = prefix + '${Date.now()}'
const files = ${JSON.stringify(assets)}.map(path => new URL(path, self.registration.scope).href)
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(files)))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))))
self.onfetch=e=>{
 const u=new URL(e.request.url)
 u.search = ''
 if (u.href === new URL('index.html', self.registration.scope).href) u.href = self.registration.scope
 if(files.includes(u.href)&&e.request.method==='GET')
 e.respondWith(caches.open(key).then(async c=>await c.match(u.href)||fetch(e.request)))
}
`,
);
