import { describe, it, expect } from "vitest";
import { checkEmail } from "./email-check";

describe("checkEmail", () => {
  it("accepts normal addresses (and trims)", () => {
    for (const e of ["jane.doe@gmail.com", " kim@classicconsigns.com ", "a+b@sub.example.org", "o'neil@yahoo.com"]) expect(checkEmail(e).ok).toBe(true);
  });
  it("flags empty, missing @ and missing ending", () => {
    expect(checkEmail("")).toMatchObject({ ok: false, reason: "No email address" });
    expect(checkEmail("janegmail.com")).toMatchObject({ ok: false, reason: "Missing the @" });
    expect(checkEmail("jane@gmail")).toMatchObject({ ok: false, suggestion: "jane@gmail.com" });
  });
  it("flags spaces and two addresses in one box", () => {
    expect(checkEmail("jane doe@gmail.com")).toMatchObject({ ok: false, reason: "Has a space in it", suggestion: "janedoe@gmail.com" });
    expect(checkEmail("a@x.com; b@y.com")).toMatchObject({ ok: false, reason: "More than one address in the box", suggestion: "a@x.com" });
    expect(checkEmail("a@x.com, b@y.com").ok).toBe(false);
  });
  it("suggests fixes for common typos", () => {
    expect(checkEmail("jane@gmial.com")).toMatchObject({ ok: false, suggestion: "jane@gmail.com" });
    expect(checkEmail("jane@yahoo.con")).toMatchObject({ ok: false, suggestion: "jane@yahoo.com" });
    expect(checkEmail("jane@hotmial.com")).toMatchObject({ ok: false, suggestion: "jane@hotmail.com" });
    expect(checkEmail("jane@somewhere.cmo")).toMatchObject({ ok: false, suggestion: "jane@somewhere.com" });
  });
  it("flags bad dots and characters", () => {
    expect(checkEmail("jane..doe@gmail.com").ok).toBe(false);
    expect(checkEmail("jane@@gmail.com").ok).toBe(false);
    expect(checkEmail("jane(at)@gmail.com").ok).toBe(false);
  });
});
