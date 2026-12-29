import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizePhotoPublicUrl } from "./photo-public-url";

test("normalizes a public photo hostname to HTTPS", () => {
  assert.equal(normalizePhotoPublicUrl(" images.mottama.store/ "), "https://images.mottama.store");
});

test("preserves an HTTPS public photo URL and path", () => {
  assert.equal(normalizePhotoPublicUrl("https://images.mottama.store/assets/"), "https://images.mottama.store/assets");
});

test("adds HTTPS to a hostname with a port", () => {
  assert.equal(normalizePhotoPublicUrl("images.mottama.store:8443"), "https://images.mottama.store:8443");
});

test("rejects non-HTTPS public photo URLs", () => {
  for (const value of ["http://images.mottama.store", "http:images.mottama.store", "mailto:images@mottama.store"]) {
    assert.throws(() => normalizePhotoPublicUrl(value), /must use HTTPS/);
  }
});

test("leaves an unset public photo URL unset", () => {
  assert.equal(normalizePhotoPublicUrl(undefined), undefined);
});
