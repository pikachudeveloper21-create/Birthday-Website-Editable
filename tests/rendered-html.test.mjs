import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the birthday passcode experience", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>A Birthday Gift for Archu<\/title>/i);
  assert.match(html, /For Archu ♡/);
  assert.match(html, /Enter a passcode/);
  assert.match(html, /UNLOCK/);
  assert.match(html, /name="robots" content="noindex, nofollow"/i);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton|TikTok/i);
});

test("keeps the complete journey and supplied media local", async () => {
  const [page, layout, packageJson, hosting] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
    readFile(new URL("../.openai/hosting.json", import.meta.url), "utf8"),
  ]);

  assert.match(page, /src="\/assets\/animation\.mp4"/);
  assert.match(page, /src="\/assets\/music\.mp3"/);
  assert.match(page, /playBalloonPop/);
  assert.match(page, /animationAudioRef/);
  assert.match(page, /src="\/assets\/last\.gif"/);
  assert.match(page, /asset="passcode"/);
  assert.match(page, /asset="wrong-passcode"/);
  assert.match(page, /asset="choice"/);
  assert.match(page, /asset="clicked-no"/);
  assert.match(page, /best woman!/);
  assert.match(page, /how incredible a woman you are/);
  assert.match(page, /playsInline/);
  assert.doesNotMatch(page, /\scontrols(?:=|\s|>)/);
  assert.match(page, /Happy Birthday, Archu/);
  assert.match(page, /Back to Start ❤️/);
  assert.match(layout, /index:\s*false, follow:\s*false/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton|site-creator-vinext-starter/);
  assert.deepEqual(JSON.parse(hosting), {
    project_id: "appgprj_6a84e6c769888191a9dfff9b0f59749e",
    d1: null,
    r2: null,
  });
});
