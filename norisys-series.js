(() => {
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const params = new URLSearchParams(window.location.search);
  const key = (params.get('series') || 'CUBE').toUpperCase();
  const order = ['CUBE','SQUARE','TG9'];

  fetch('data/norisys-products.json')
    .then(response => {
      if (!response.ok) throw new Error('Could not load Norisys series data');
      return response.json();
    })
    .then(data => {
      const series = (data.series || {})[key];
      if (!series) {
        window.location.replace('norisys.html');
        return;
      }

      const index = String(order.indexOf(key) + 1).padStart(2, '0');
      document.title = `Norisys ${series.title} Series | Badrudin Yoosufbhai & Company`;
      $('nr-series-breadcrumb').textContent = series.title;
      $('nr-series-title').textContent = `Norisys ${series.title}`;
      $('nr-series-index').textContent = `SERIES OVERVIEW / ${index}`;
      $('nr-series-summary').textContent = series.summary;
      $('nr-series-heading').textContent = series.eyebrow || `${series.title} modular electrical installation system`;
      $('nr-series-description').textContent = series.description;
      $('nr-series-materials').textContent = series.materials;
      $('nr-series-engineering').textContent = series.engineering;
      $('nr-series-meta-name').textContent = `${series.title} SERIES`;

      const hero = $('nr-series-hero-image');
      hero.src = series.hero;
      hero.alt = `Norisys ${series.title} series product system`;
      $('nr-series-hero-caption').textContent = `${series.title} / NORISYS PRODUCT RANGE`;

      $('nr-series-categories').innerHTML = (series.categories || [])
        .map(category => `<span class="nr-category-chip">${esc(category)}</span>`)
        .join('');

      $('nr-series-featured').innerHTML = (series.featured || []).slice(0, 3).map((product, i) => `
        <article class="nr-featured-product nr-series-featured-card">
          <img src="${esc(product.image)}" alt="${esc(product.name)}" loading="lazy">
          <div>
            <span>${esc(product.category)}</span>
            <h3>${esc(product.name)}</h3>
            <p>${esc(product.description)}</p>
            <small>${esc(product.reference || `SELECTED ${series.title.toUpperCase()} RANGE`)}</small>
          </div>
        </article>
      `).join('');

      const message = `Hello, I would like to enquire about the Norisys ${series.title} Series.`;
      $('nr-series-enquiry').href = `https://wa.me/919879524860?text=${encodeURIComponent(message)}`;
    })
    .catch(error => {
      console.error(error);
      $('nr-series-title').textContent = 'Series information unavailable';
      $('nr-series-summary').textContent = 'Please return to the Norisys page or contact our team.';
      $('nr-series-featured').innerHTML = '<p class="nr-series-disclaimer">The series information could not be loaded. Please open the website through your web server and check the data folder.</p>';
    });

  const year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();
})();
