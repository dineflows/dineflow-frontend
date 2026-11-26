import { beforeEach, describe, expect, it } from "vitest";
import { setSoundEnabled, soundEnabled } from "./sound";

describe("sound preference", () => {
  beforeEach(() => window.localStorage.clear());

  it("is off until someone turns it on", () => {
    expect(soundEnabled()).toBe(false);
    setSoundEnabled(true);
    expect(soundEnabled()).toBe(true);
    setSoundEnabled(false);
    expect(soundEnabled()).toBe(false);
  });
});
