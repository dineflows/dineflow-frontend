import { describe, expect, it } from "vitest";
import { MAX_IMAGE_BYTES, validateImage } from "./image";

describe("validateImage", () => {
  it("accepts JPEG, PNG and WebP up to 5 MB", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp"]) {
      expect(validateImage({ type, size: MAX_IMAGE_BYTES })).toBeNull();
    }
  });
  it("rejects other types and big files", () => {
    expect(validateImage({ type: "image/gif", size: 10 })).not.toBeNull();
    expect(validateImage({ type: "image/svg+xml", size: 10 })).not.toBeNull();
    expect(validateImage({ type: "image/png", size: MAX_IMAGE_BYTES + 1 })).not.toBeNull();
  });
});