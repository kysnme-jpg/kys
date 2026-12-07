import { describe, it, expect } from "vitest";
import { formatPhone } from "./phone";

describe("formatPhone", () => {
  it("adds dashes to a 10-digit number", () => expect(formatPhone("4438151047")).toBe("443-815-1047"));
  it("tidies other US styles", () => {
    expect(formatPhone("(443) 815-1047")).toBe("443-815-1047");
    expect(formatPhone("443.815.1047")).toBe("443-815-1047");
    expect(formatPhone(" 443 815 1047 ")).toBe("443-815-1047");
    expect(formatPhone("+1 443 815 1047")).toBe("443-815-1047");
    expect(formatPhone("14438151047")).toBe("443-815-1047");
  });
  it("leaves numbers it can't be sure about as typed", () => {
    expect(formatPhone("443-815-1047 ext 12")).toBe("443-815-1047 ext 12");
    expect(formatPhone("+44 20 7946 0958")).toBe("+44 20 7946 0958");
    expect(formatPhone("555-0100")).toBe("555-0100");
  });
  it("keeps empty values empty", () => {
    expect(formatPhone("")).toBe("");
    expect(formatPhone(null)).toBeNull();
    expect(formatPhone(undefined)).toBeUndefined();
  });
});
