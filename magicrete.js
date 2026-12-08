(function () {
  const grid = document.getElementById("mgGrid");
  if (!grid) return;
  let products = [];
  const search = document.getElementById("mgSearch"),
    category = document.getElementById("mgCategory"),
    count = document.getElementById("mgCount"),
    empty = document.getElementById("mgEmpty");
  fetch("data/magicrete-products.json")
    .then((r) => {
      if (!r.ok) throw new Error("Could not load Magicrete product data");
      return r.json();
    })
    .then((data) => {
      products = data;
      render();
    })
    .catch(() => {
      grid.innerHTML =
        '<p class="mg-load-error">Product data could not be loaded. Run the website through Live Server, XAMPP or web hosting.</p>';
    });
  function render() {
    const q = (search.value || "").trim().toLowerCase(),
      c = category.value;
    const rows = products.filter(
      (p) =>
        (c === "all" || p.category === c) &&
        (!q ||
          [p.name, p.category, p.short, p.description]
            .join(" ")
            .toLowerCase()
            .includes(q)),
    );
    count.textContent = String(rows.length).padStart(2, "0") + " PRODUCTS";
    empty.hidden = rows.length !== 0;
    grid.innerHTML = rows
      .map(
        (p, i) =>
          `<article class="mg-card"><a href="products/magicrete/${p.slug}.html"><div class="mg-card-image"><img src="${p.image}" alt="${p.name}" loading="lazy"><span>${String(i + 1).padStart(2, "0")}</span></div><div class="mg-card-body"><small>${p.category}</small><h3>${p.name}</h3><p>${p.short}</p><div class="mg-card-foot"><b>Explore product</b><span>↗</span></div></div></a></article>`,
      )
      .join("");
  }
  search.addEventListener("input", render);
  category.addEventListener("change", render);
})();
