import { test } from "node:test";
import assert from "node:assert/strict";
import { renderSongInfo, safeThumbnailUrl } from "../extension/src/constants/templates.js";

test("song title and artist from WebSocket are escaped", () => {
  const html = renderSongInfo({
    title: '<img src=x onerror="alert(1)">',
    formatted_text: "<script>alert(2)</script>",
    status: 1,
  });
  assert.ok(!html.includes("<img src=x"), html);
  assert.ok(!html.includes("<script>"), html);
  assert.ok(html.includes("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;"), html);
  assert.ok(html.includes("&lt;script&gt;alert(2)&lt;/script&gt;"), html);
});

test("thumbnail cannot break out of the src attribute", () => {
  const html = renderSongInfo({
    title: "t",
    thumbnail: 'https://i.ytimg.com/a.jpg" onload="alert(3)',
    status: 0,
  });
  assert.ok(!html.includes('" onload="'), html);
});

test("thumbnail must be https on an allowed host", () => {
  assert.equal(safeThumbnailUrl("javascript:alert(1)"), "");
  assert.equal(safeThumbnailUrl("http://i.ytimg.com/vi/x/hq.jpg"), "");
  assert.equal(safeThumbnailUrl("https://evil.example/x.jpg"), "");
  assert.equal(safeThumbnailUrl("https://ytimg.com.evil.example/x.jpg"), "");
  assert.equal(safeThumbnailUrl("https://i.ytimg.com/vi/x/hq.jpg"), "https://i.ytimg.com/vi/x/hq.jpg");
  assert.equal(
    safeThumbnailUrl("https://lh3.googleusercontent.com/abc=w120-h120"),
    "https://lh3.googleusercontent.com/abc=w120-h120",
  );
  const html = renderSongInfo({ title: "t", thumbnail: "https://evil.example/x.jpg", status: 1 });
  assert.ok(!html.includes("<img"), html);
});
