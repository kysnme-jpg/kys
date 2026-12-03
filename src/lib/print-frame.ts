// Print a self-contained HTML document from inside the current page, using a
// hidden frame — no pop-up window.
//
// Why: a pop-up opened with window.open shares the page's main thread, so while
// its print dialog is open the page is frozen; if the pop-up (or the system print
// dialog) ends up behind the main window, the browser looks stuck. Printing from
// a frame in the page keeps the print dialog in front of the page you're on.

export function printHtml(html: string): void {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  // Off-screen but with a real page size, so every browser lays it out properly.
  Object.assign(frame.style, { position: "fixed", left: "-10000px", top: "0", width: "8.5in", height: "11in", border: "0" });
  document.body.appendChild(frame);

  const win = frame.contentWindow;
  const doc = frame.contentDocument;
  if (!win || !doc) { frame.remove(); return; }

  let removed = false;
  const cleanup = () => { if (!removed) { removed = true; setTimeout(() => frame.remove(), 500); } };

  doc.open();
  doc.write(html);
  doc.close();

  const ready = () => {
    // Wait for images (logos, photos) so they appear on the printout.
    const pending = Array.from(doc.images).filter((img) => !img.complete);
    Promise.all(pending.map((img) => new Promise((done) => { img.addEventListener("load", done, { once: true }); img.addEventListener("error", done, { once: true }); })))
      .then(() => {
        win.addEventListener("afterprint", cleanup, { once: true });
        win.focus();
        win.print(); // Chrome waits here until the dialog closes; others fire afterprint.
        setTimeout(cleanup, 60_000); // backstop
      });
  };
  if (doc.readyState === "complete") setTimeout(ready, 50);
  else frame.addEventListener("load", ready, { once: true });
}
