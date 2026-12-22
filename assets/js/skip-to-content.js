/**
 * Wire up the "Skip to Content" link without Alpine.
 *
 * Mirrors the previous Alpine component: hide the link when the page has no
 * `#main` target, and on click move focus to main.
 */
export function skipToContent() {
  const skipLink = document.getElementById("skip-to-content");
  if (!skipLink) return;

  const main = document.getElementById("main");
  if (!main) {
    skipLink.classList.add("hidden");
    return;
  }

  skipLink.addEventListener("click", function (event) {
    event.preventDefault();
    main.tabIndex = -1;
    main.focus();
  });
}
