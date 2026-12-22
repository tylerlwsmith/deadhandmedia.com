import { whenPath } from "./helpers";
import { toggleNavigation } from "./toggle-navigation";
import { skipToContent } from "./skip-to-content";
import { blogPageInit } from "./blog-page";
import { makeScrollToTopButton } from "./scroll-to-top-button";

/**
 * Site-wide JS.
 */
document.addEventListener("DOMContentLoaded", toggleNavigation);

/**
 * Skip-to-content link (header is on every page).
 */
document.addEventListener("DOMContentLoaded", skipToContent);

/**
 * Blog page.
 */
document.addEventListener(
  "DOMContentLoaded",
  whenPath("/blog/", blogPageInit)
);
document.addEventListener(
  "DOMContentLoaded",
  whenPath("/blog/", makeScrollToTopButton)
);
