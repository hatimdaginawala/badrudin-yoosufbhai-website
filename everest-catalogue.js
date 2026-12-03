/* Everest collection category filters and product rendering.
   Requires data/products.json with all Everest product families. */
(() => {
  const grid = document.getElementById('ev-product-grid');
  if (!grid) return;

  const buttons = [...document.querySelectorAll('[data-category]')];
  const searchInput = document.getElementById('ev-search-input');
  const sortSelect = document.getElementById('ev-sort-select');
  const title = document.getElementById('ev-results-title');
  const total = document.getElementById('ev-results-total');
  const activeFilter = document.getElementById('ev-active-filter');
  const empty = document.getElementById('ev-empty');
  const clearButton = document.getElementById('ev-clear-filter');
  const resetButton = document.getElementById('ev-reset-search');

  let products = [];
  let selectedCategory = 'all';
  let query = '';
  let sort = 'default';

  const familyOf = product => {
    const id = String(product.id || '').toLowerCase();
    const text = `${product.series || ''} ${product.category || ''} ${product.designFamily || ''}`.toLowerCase();

    // Dedicated board systems must be resolved before the generic ArteSeries fallback.
    if (id === 'rapicon' || text.includes('rapicon')) return 'rapicon';
    if (id === 'superhd' || text.includes('superhd') || text.includes('super hd')) return 'superhd';

    if (text.includes('jaali') || text.includes('designer jaalis')) return 'designer-jaalis';
    if (text.includes('artestone')) return 'artestone';
    if (text.includes('artewood')) return 'artewood';
    if (text.includes('arteseries')) return 'arteseries';

    // Preserve the existing default for legacy ArteSeries products.
    return 'arteseries';
  };

  const familyLabel = family => ({
    arteseries: 'ArteSeries',
    artestone: 'Artestone',
    artewood: 'Artewood',
    'designer-jaalis': 'Designer Jaalis',
    rapicon: 'Rapicon',
    superhd: 'SuperHD Boards'
  })[family] || 'Everest';

  const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[char]);

  const productDescription = product => {
    const source = product.tagline || product.description || '';
    return source.length > 115 ? `${source.slice(0, 112).trim()}…` : source;
  };

  const updateCounts = () => {
    const counts = {
      all: products.length,
      arteseries: products.filter(p => familyOf(p) === 'arteseries').length,
      artestone: products.filter(p => familyOf(p) === 'artestone').length,
      artewood: products.filter(p => familyOf(p) === 'artewood').length,
      'designer-jaalis': products.filter(p => familyOf(p) === 'designer-jaalis').length,
      rapicon: products.filter(p => familyOf(p) === 'rapicon').length,
      superhd: products.filter(p => familyOf(p) === 'superhd').length
    };
    document.querySelectorAll('[data-count]').forEach(node => {
      const key = node.dataset.count;
      const n = counts[key] ?? 0;
      const suffix = key === 'all' ? 'products'
        : key === 'arteseries' || key === 'designer-jaalis' ? 'designs'
        : key === 'rapicon' || key === 'superhd' ? 'products'
        : 'finishes';
      node.textContent = `${n} ${suffix}`;
    });
  };

  const filteredProducts = () => {
    let result = products.filter(product => {
      const family = familyOf(product);
      const categoryMatch = selectedCategory === 'all' || family === selectedCategory;
      const haystack = [
        product.name, product.id, product.series, product.category,
        product.tagline, product.description, product.designNote, product.designFamily,
        ...(product.applications || []), ...(product.features || [])
      ].join(' ').toLowerCase();
      return categoryMatch && (!query || haystack.includes(query));
    });

    if (sort === 'az') result.sort((a,b) => a.name.localeCompare(b.name));
    if (sort === 'za') result.sort((a,b) => b.name.localeCompare(a.name));
    return result;
  };

  const render = () => {
    const shown = filteredProducts();
    const categoryTitle = selectedCategory === 'all' ? 'All Everest products' : `${familyLabel(selectedCategory)} collection`;
    title.textContent = categoryTitle;
    total.textContent = `${shown.length} ${shown.length === 1 ? 'product' : 'products'}`;

    const filterLabel = selectedCategory === 'all' ? 'All products' : familyLabel(selectedCategory);
    activeFilter.innerHTML = `<span>Showing</span> <b>${safe(filterLabel)}</b>${query ? ` <span>matching “${safe(query)}”</span>` : ''}<button type="button" id="ev-clear-filter">Clear filters ×</button>`;
    document.getElementById('ev-clear-filter')?.addEventListener('click', resetFilters);

    grid.innerHTML = shown.map((product, index) => {
      const images = product.images || [];
      const primary = images[0] || 'assets/hero-building.jpg';
      const secondary = images[1] || primary;
      const family = familyOf(product);
      const href = `products/everest/${encodeURIComponent(product.id)}.html`;
      const alt = `${product.name} ${familyLabel(family)} surface finish`;
      return `
        <article class="ev-product-card">
          <a class="ev-card-link" href="${href}" aria-label="View ${safe(product.name)} product details">
            <span class="ev-card-media">
              <img class="ev-card-primary" src="${safe(primary)}" alt="${safe(alt)}" loading="lazy">
              <img class="ev-card-secondary" src="${safe(secondary)}" alt="" loading="lazy" aria-hidden="true">
              <span class="ev-card-number">${String(index + 1).padStart(2,'0')}</span>
              <span class="ev-card-family">${safe(familyLabel(family))}</span>
            </span>
            <span class="ev-card-body">
              <span class="ev-card-overline">${safe(product.category || familyLabel(family))}</span>
              <h4>${safe(product.name)}</h4>
              <p>${safe(productDescription(product))}</p>
              <span class="ev-card-footer"><span>View product details</span><b>↗</b></span>
            </span>
          </a>
        </article>`;
    }).join('');

    const noResults = shown.length === 0;
    grid.hidden = noResults;
    empty.hidden = !noResults;
    grid.setAttribute('aria-busy', 'false');
  };

  const setCategory = category => {
    selectedCategory = category;
    buttons.forEach(button => {
      const active = button.dataset.category === category;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    render();
  };

  function resetFilters() {
    selectedCategory = 'all';
    query = '';
    sort = 'default';
    searchInput.value = '';
    sortSelect.value = 'default';
    setCategory('all');
  }

  buttons.forEach(button => button.addEventListener('click', () => setCategory(button.dataset.category)));
  searchInput.addEventListener('input', () => {
    query = searchInput.value.trim().toLowerCase();
    render();
  });
  sortSelect.addEventListener('change', () => {
    sort = sortSelect.value;
    render();
  });
  resetButton.addEventListener('click', resetFilters);

  fetch('data/products.json')
    .then(response => {
      if (!response.ok) throw new Error(`Catalogue request failed: ${response.status}`);
      return response.json();
    })
    .then(data => {
      products = data.brands?.everest?.products || [];
      updateCounts();
      render();
      if (!products.length) {
        grid.innerHTML = '<div class="ev-loading">No Everest products have been added to the catalogue yet.</div>';
        grid.hidden = false;
      }
    })
    .catch(error => {
      console.error('Everest catalogue:', error);
      grid.innerHTML = '<div class="ev-loading">The product catalogue could not be loaded. Please check that data/products.json is available and run the site through a local web server.</div>';
      grid.hidden = false;
      total.textContent = 'Catalogue unavailable';
    });
})();
