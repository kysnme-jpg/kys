import { describe, it, expect } from "vitest";
import { renderBroadcastHtml } from "./email";

describe("email blast flyer", () => {
  it("shows a picture flyer in the email with a link to it", () => {
    const html = renderBroadcastHtml("Holiday sale", "Come see us!", "Classic Consigns", { url: "https://www.classicconsigns.com/api/photos/s1/f.jpg", kind: "image" });
    expect(html).toContain('<img src="https://www.classicconsigns.com/api/photos/s1/f.jpg"');
    expect(html).toContain("View the flyer");
  });
  it("gives a PDF flyer an open button", () => {
    const html = renderBroadcastHtml("Holiday sale", "Come see us!", "Classic Consigns", { url: "https://x.test/api/photos/s1/f.pdf", kind: "pdf" });
    expect(html).toContain("Open the flyer (PDF)");
    expect(html).not.toContain("<img");
  });
  it("no flyer, no extra", () => expect(renderBroadcastHtml("Hi", "Msg", "Store")).not.toContain("flyer"));
});
