(() => {
  const grid = document.getElementById('ej-grid');
  if (!grid) return;

  const cards = [...grid.querySelectorAll('[data-jaali-card]')];
  const filters = [...document.querySelectorAll('[data-jaali-filter]')];
  const search = document.getElementById('ej-search');
  const count = document.getElementById('ej-result-count');
  const empty = document.getElementById('ej-empty');
  let activeFamily = 'all';

  function applyFilters() {
    const query = (search?.value || '').trim().toLowerCase();
    let visible = 0;
    cards.forEach(card => {
      const familyMatch = activeFamily === 'all' || card.dataset.family === activeFamily;
      const textMatch = !query || (card.dataset.search || '').includes(query);
      const show = familyMatch && textMatch;
      card.hidden = !show;
      if (show) visible++;
    });
    if (count) count.textContent = `${visible} ${visible === 1 ? 'design' : 'designs'}`;
    if (empty) empty.hidden = visible !== 0;
  }

  filters.forEach(button => {
    button.addEventListener('click', () => {
      activeFamily = button.dataset.jaaliFilter;
      filters.forEach(item => {
        const active = item === button;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      applyFilters();
    });
  });

  search?.addEventListener('input', applyFilters);
  applyFilters();
})();
