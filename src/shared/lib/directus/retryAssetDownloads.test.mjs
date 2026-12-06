import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import { createDirectusAssetFetch } from "./retryAssetDownloads.mjs";

test("retries a Directus asset whose 200 response is interrupted after the headers", async (context) => {
  const image = Buffer.from([1, 2, 3, 4]);
  const requestHeaders = [];
  const warnings = [];
  let interruptedResponse;
  const server = createServer((request, response) => {
    requestHeaders.push(request.headers);
    response.setHeader("Content-Length", image.length);
    if (requestHeaders.length === 1) {
      interruptedResponse = response;
      response.setHeader("ETag", '"incomplete"');
      response.write(image.subarray(0, 2));
    } else {
      response.setHeader("ETag", '"complete"');
      response.end(image);
    }
  });
  context.after(() => {
    server.closeAllConnections();
    server.close();
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");

  const assetsUrl = new URL(`http://127.0.0.1:${server.address().port}/cms/assets/`);
  const download = createDirectusAssetFetch(async (input, init) => {
    const response = await fetch(input, init);
    if (response.headers.get("etag") === '"incomplete"') interruptedResponse.destroy();
    return response;
  }, assetsUrl, { info() {}, warn: (message) => warnings.push(message) });
  const request = new Request(new URL("sample?access_token=example-token", assetsUrl), {
    headers: { "If-None-Match": '"cached"' },
  });

  const response = await download(request, { redirect: "manual" });

  assert.equal(response.url, request.url);
  assert.equal(response.headers.get("etag"), '"complete"');
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), image);
  assert.deepEqual(requestHeaders.map((headers) => headers["if-none-match"]), ['"cached"', '"cached"']);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /\/cms\/assets\/sample.*attempt 1\/3.*"status":200.*"code":"(?:UND_ERR_SOCKET|ECONNRESET)"/);
  assert.doesNotMatch(warnings[0], /example-token/);
});

test("gives up after three failed downloads and preserves the original error", async () => {
  const assetsUrl = new URL("https://cms.example.com/assets/");
  const error = new TypeError("fetch failed", {
    cause: Object.assign(new Error("socket closed"), { code: "UND_ERR_SOCKET", socket: { bytesRead: 123 } }),
  });
  const warnings = [];
  const download = createDirectusAssetFetch(async () => {
    throw error;
  }, assetsUrl, { info() {}, warn: (message) => warnings.push(message) });

  await assert.rejects(download(new URL("sample", assetsUrl)), (failure) => failure === error);

  assert.equal(warnings.length, 3);
  assert.match(warnings[2], /attempt 3\/3, giving up.*"cause":"socket closed".*"socketBytesRead":123/);
});
