// Performance split of public/data/archive.json (content is unchanged, only divided).
// archive-core.json  = everything needed for the Tree, Search and Places first paint.
// archive-extra.json = long profile notes/claims, source write-ups, stories and book chapters,
//                      fetched right after the first paint and merged back in place.
// Re-run after any edit to archive.json:  node scripts/split-archive.mjs
import fs from "node:fs";
import crypto from "node:crypto";
const raw = fs.readFileSync(new URL("../public/data/archive.json", import.meta.url));
const d = JSON.parse(raw);
const hash = crypto.createHash("sha1").update(raw).digest("hex").slice(0, 12);
const core = JSON.parse(raw);
const extra = { hash, people: {}, sources: {}, stories: core.stories || [], chapters: core.chapters || [] };
const PERSON_DEFER = ["notes", "claims"];
const SOURCE_DEFER = ["summary", "facts", "transcription", "notes"];
for (const p of core.people) {
  const o = {};
  for (const k of PERSON_DEFER) if (k in p) { o[k] = p[k]; delete p[k]; }
  if (Object.keys(o).length) extra.people[p.id] = o;
}
for (const s of core.sources) {
  const o = {};
  for (const k of SOURCE_DEFER) if (k in s) { o[k] = s[k]; delete s[k]; }
  if (Object.keys(o).length) extra.sources[s.id] = o;
}
delete core.stories;
delete core.chapters;
core.__split = hash;
fs.writeFileSync(new URL("../public/data/archive-core.json", import.meta.url), JSON.stringify(core));
fs.writeFileSync(new URL("../public/data/archive-extra.json", import.meta.url), JSON.stringify(extra));
console.log("split", hash);
