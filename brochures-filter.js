(() => {
  "use strict";

  function initBrochureFilters() {
    const grid = document.getElementById("library-grid");
    const searchInput = document.getElementById("document-search");
    const filterButtons = Array.from(document.querySelectorAll(".library-filters [data-filter]"));
    const count = document.getElementById("document-count");
    const emptyMessage = document.getElementById("document-empty");

    if (!grid || !searchInput || !filterButtons.length) return;

    const cards = Array.from(grid.querySelectorAll(".library-card"));
    let activeBrand = "all";

    function applyFilters() {
      const query = searchInput.value.trim().toLocaleLowerCase();
      let visibleCount = 0;

      cards.forEach((card) => {
        const brand = (card.dataset.brand || "").trim().toLocaleLowerCase();
        const searchableText = [
          card.dataset.search || "",
          card.textContent || "",
          card.querySelector("b")?.textContent || "",
          card.querySelector("small")?.textContent || ""
        ].join(" ").toLocaleLowerCase();

        const brandMatches = activeBrand === "all" || brand === activeBrand;
        const searchMatches = !query || searchableText.includes(query);
        const isVisible = brandMatches && searchMatches;

        // Set display explicitly because page-level card CSS may override [hidden].
        card.hidden = !isVisible;
        card.style.display = isVisible ? "" : "none";

        if (isVisible) visibleCount += 1;
      });

      if (count) {
        count.textContent = `${visibleCount} ${visibleCount === 1 ? "document" : "documents"}`;
      }
      if (emptyMessage) {
        emptyMessage.hidden = visibleCount !== 0;
        emptyMessage.style.display = visibleCount === 0 ? "block" : "none";
      }
    }

    filterButtons.forEach((button) => {
      button.addEventListener("click", () => {
        activeBrand = (button.dataset.filter || "all").toLocaleLowerCase();

        filterButtons.forEach((item) => {
          const selected = item === button;
          item.classList.toggle("is-active", selected);
          item.setAttribute("aria-pressed", selected ? "true" : "false");
        });

        applyFilters();
      });
    });

    searchInput.addEventListener("input", applyFilters);

    // Initialize accessibility state and visible count on page load.
    filterButtons.forEach((button) => {
      const selected = (button.dataset.filter || "all").toLocaleLowerCase() === activeBrand;
      button.setAttribute("aria-pressed", selected ? "true" : "false");
    });
    applyFilters();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initBrochureFilters, { once: true });
  } else {
    initBrochureFilters();
  }
})();
