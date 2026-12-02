import { describe, it, expect } from "vitest";
import { toE164 } from "./sms";

describe("toE164", () => {
  it("formats US numbers", () => {
    expect(toE164("443-841-9730")).toBe("+14438419730");
    expect(toE164("(443) 841 9730")).toBe("+14438419730");
    expect(toE164("1 443 841 9730")).toBe("+14438419730");
  });
  it("keeps international numbers that start with +", () => {
    expect(toE164("+44 20 7946 0958")).toBe("+442079460958");
  });
  it("rejects things that aren't phone numbers", () => {
    expect(toE164("")).toBe("");
    expect(toE164("12345")).toBe("");
    expect(toE164(null)).toBe("");
  });
});
