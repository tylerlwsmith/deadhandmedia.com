import gsap from "gsap";

const SORT_TAGS_BY = {
  COUNT: "COUNT",
  NAME: "NAME",
};

/**
 * Wire up the blog list tag filter + sidebar imperatively (no Alpine).
 *
 * Filter state lives in closure variables and is applied via {@link applyFilters}
 * / {@link applySort}. The GSAP timeline that animates the mobile sidebar is
 * unchanged.
 */
export function blogPageInit() {
  let activeFilters = [];
  let sortTagsBy = null; // Hydrate after page load.
  let sidebarIsOpen = false;
  let activeFilterContainerSticky = false;

  const sidebarOpenTimeline = makeSidebarTimeline();
  if (sidebarIsOpen) {
    sidebarOpenTimeline.tweenTo("open").duration(0);
  }

  const activeFilterContainer = document.querySelector(
    ".active-filter__container"
  );
  const activeFilterList = document.querySelector(".active-filter__list");
  const resetButton = document.querySelector("#reset-filters");
  const mobileToggle = document.querySelector(".blog-filter__mobile-toggle");
  const sidebar = document.querySelector(".blog-filter__sidebar");

  /**
   * Find the sidebar checkbox for a tag and uncheck it, keeping the sidebar in
   * sync when a filter is removed another way (a chip click or a reset).
   */
  function uncheckFilter(tag) {
    const checkbox = [...document.querySelectorAll("input.blog-filter")].find(
      (input) => input.value === tag
    );
    if (checkbox) checkbox.checked = false;
  }

  function toggleSidebar() {
    sidebarIsOpen = !sidebarIsOpen;
    if (sidebarIsOpen) {
      sidebarOpenTimeline.play();
    } else {
      sidebarOpenTimeline.reverse();
    }
    applyFilters();
  }

  function closeSidebar() {
    if (!sidebarIsOpen) return;
    sidebarIsOpen = false;
    sidebarOpenTimeline.reverse();
    applyFilters();
  }

  function applyFilters() {
    // Posts: OR semantics. A post is visible when no filters are active or it
    // carries at least one active tag. This is equivalent to the original
    // postIsVisible: `(activeFilters.length > 0 && noMatch) ? false : true`.
    document.querySelectorAll(".blog-preview").forEach((article) => {
      const tags = JSON.parse(article.dataset.tags || "[]");
      const visible =
        activeFilters.length === 0 ||
        tags.some((tag) => activeFilters.includes(tag));
      article.style.display = visible ? "" : "none";
    });

    // Year headings and the per-post tag/meta lists are only shown while
    // filtering.
    document
      .querySelectorAll(".page-blog-list__year-heading")
      .forEach((heading) => {
        heading.style.display = activeFilters.length === 0 ? "" : "none";
      });

    document
      .querySelectorAll(".blog-preview__tag-list, .blog-preview__meta-list")
      .forEach((list) => {
        list.style.display = activeFilters.length > 0 ? "" : "none";
      });

    // Rebuild the active-filter chips. The list is empty (and hidden) when there
    // are no active filters.
    if (activeFilterList) {
      activeFilterList.textContent = "";
      if (activeFilters.length === 0) {
        activeFilterList.style.display = "none";
      } else {
        activeFilterList.style.display = "";

        const label = document.createElement("span");
        label.className = "active-filter__label";
        label.textContent = "Active Filters:";
        activeFilterList.appendChild(label);

        activeFilters.forEach((tag) => {
          const button = document.createElement("button");
          button.className = "active-filter";
          button.textContent = `× ${tag}`;
          button.addEventListener("click", () => {
            activeFilters = activeFilters.filter((filter) => filter !== tag);
            uncheckFilter(tag);
            applyFilters();
          });
          activeFilterList.appendChild(button);
        });
      }
    }

    if (resetButton) {
      resetButton.disabled = activeFilters.length === 0;
    }

    if (mobileToggle) {
      mobileToggle.setAttribute("aria-expanded", String(sidebarIsOpen));
    }

    if (activeFilterContainer) {
      activeFilterContainer.classList.toggle(
        "active-filter__container--stuck",
        activeFilterContainerSticky
      );
    }
  }

  function applySort(sortBy) {
    try {
      ({
        [SORT_TAGS_BY.NAME]() {
          const list = document.querySelector("[data-filter-list]");
          const listItems = [...list.querySelectorAll("li[data-filter-name]")];
          const getName = (el) => el.dataset.filterName;

          listItems
            .sort((a, b) => getName(a).localeCompare(getName(b)))
            .forEach((el) => list.appendChild(el));
        },
        [SORT_TAGS_BY.COUNT]() {
          const list = document.querySelector("[data-filter-list]");
          const listItems = [...list.querySelectorAll("li[data-filter-count]")];
          const getCount = (el) => el.dataset.filterCount;

          listItems
            .sort((a, b) => getCount(b) - getCount(a))
            .forEach((el) => list.appendChild(el));
        },
      })[sortBy]();
    } catch (e) {
      console.error(e);
    }
  }

  // --- Event wiring ---

  document.querySelectorAll("input.blog-filter").forEach((checkbox) => {
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) {
        if (!activeFilters.includes(checkbox.value)) {
          activeFilters.push(checkbox.value);
        }
      } else {
        activeFilters = activeFilters.filter((filter) => filter !== checkbox.value);
      }
      applyFilters();
    });
  });

  document.querySelectorAll('input[name="sort_tags_by"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      if (!radio.checked) return;
      sortTagsBy = radio.value;
      applySort(sortTagsBy);
    });
  });

  if (resetButton) {
    resetButton.addEventListener("click", () => {
      activeFilters = [];
      document
        .querySelectorAll("input.blog-filter")
        .forEach((checkbox) => (checkbox.checked = false));
      applyFilters();
    });
  }

  if (mobileToggle) {
    mobileToggle.addEventListener("click", () => {
      // Defer so the click-outside handler below runs first. When the sidebar is
      // closed this keeps closeSidebar() a no-op, so the toggle opens it.
      setTimeout(() => toggleSidebar(), 0);
    });
  }

  // Clicking outside the sidebar closes it (the mobile toggle is outside it too,
  // but closeSidebar() is a no-op while it is already closed).
  document.addEventListener("click", (event) => {
    if (sidebar && !sidebar.contains(event.target)) {
      closeSidebar();
    }
  });

  // Sticky shadow on scroll.
  const observer = new IntersectionObserver(
    ([observerEntry]) => {
      activeFilterContainerSticky = observerEntry.intersectionRatio !== 1;
      applyFilters();
    },
    { threshold: [0, 1], rootMargin: "-1px" }
  );
  if (activeFilterContainer) {
    observer.observe(activeFilterContainer);
  }

  document.addEventListener("unload", function cleanup() {
    observer.disconnect();
    document.removeEventListener("unload", cleanup);
  });

  /**
   * Read the filter state back out of the DOM (checked tag checkboxes and the
   * selected sort radio).
   */
  function hydrateStateFromDOM() {
    const checkedSort = document.querySelector('[name="sort_tags_by"]:checked');
    sortTagsBy = checkedSort ? checkedSort.value : null;

    activeFilters = [...document.querySelectorAll("input.blog-filter:checked")].map(
      (el) => el.value
    );
  }

  // Initial render, and re-render on back/forward (BFCache) restore.
  //
  // https://web.dev/bfcache/
  function render() {
    hydrateStateFromDOM();
    applyFilters();
    applySort(sortTagsBy);
  }

  window.addEventListener("pageshow", render);
  render();
}

/**
 * TODO: There's a bug here somewhere. If the page starts on mobile with the
 *       sidebar hidden by the media query, the animation completel breaks.
 */

function makeSidebarTimeline() {
  return gsap
    .timeline({ paused: true })
    .from(".blog-filter__sidebar", { display: "none", duration: 0 }, "closed")
    .from(
      ".blog-filter__sidebar",
      { width: 0, display: "block", duration: 0.2 },
      "closed"
    )
    .to(
      ".blog-filter__sidebar",
      { width: "auto", duration: 0 }, // duration: 0 prevents start delay on reverse.
      "open"
    );
}
