(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const grid = $("nr-series-overview-grid");
  const order = ["CUBE", "SQUARE", "TG9"];
  fetch("data/norisys-products.json")
    .then((r) => {
      if (!r.ok) throw new Error("Could not load Norisys series data");
      return r.json();
    })
    .then((data) => {
      const series = data.series || {};
      grid.innerHTML = order
        .map((key, i) => {
          const s = series[key];
          if (!s) return "";
          const href = `norisys-series.html?series=${key}`;
          return `<article class="nr-overview-card">
          <a class="nr-overview-card-heading" href="${href}">
            <div><span class="nr-kicker">0${i + 1} / NORISYS SERIES</span><h3>${esc(s.title)}</h3><p>${esc(s.summary)}</p></div>
            <span class="nr-overview-arrow">↗</span>
          </a>
          <div class="nr-overview-products">${(s.featured || [])
            .slice(0, 3)
            .map(
              (p) => `
            <a class="nr-overview-product" href="${href}">
              <span class="nr-overview-product-image"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy"></span>
              <span class="nr-overview-product-copy"><small>${esc(p.category)}</small><b>${esc(p.name)}</b><em>Explore ${esc(s.title)} series ↗</em></span>
            </a>`,
            )
            .join("")}</div>
          <a class="nr-overview-cta" href="${href}">Explore ${esc(s.title)} series <b>↗</b></a>
        </article>`;
        })
        .join("");
    })
    .catch((err) => {
      console.error(err);
      grid.innerHTML =
        '<p class="nr-no-results">The Norisys series information could not be loaded. Please check the data folder and open the website through a web server.</p>';
    });
  const year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();
})();
