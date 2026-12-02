(() => {
  const input = document.getElementById('document-search');
  const grid = document.getElementById('library-grid');
  if (!input || !grid) return;
  const cards = [...grid.querySelectorAll('.library-card')];
  const buttons = [...document.querySelectorAll('.library-filters [data-filter]')];
  const count = document.getElementById('document-count');
  const empty = document.getElementById('library-empty');
  let activeFilter = 'all';
  const apply = () => {
    const q = input.value.trim().toLowerCase();
    let visible = 0;
    cards.forEach(card => {
      const matchBrand = activeFilter === 'all' || card.dataset.brand === activeFilter;
      const matchText = !q || (card.dataset.search || '').includes(q);
      const show = matchBrand && matchText;
      card.hidden = !show;
      if (show) visible++;
    });
    count.textContent = `${visible} ${visible === 1 ? 'document' : 'documents'}`;
    empty.hidden = visible !== 0;
  };
  buttons.forEach(button => button.addEventListener('click', () => {
    activeFilter = button.dataset.filter;
    buttons.forEach(item => {
      const selected = item === button;
      item.classList.toggle('is-active', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    apply();
  }));
  input.addEventListener('input', apply);
  buttons.forEach(button => button.setAttribute('aria-pressed', String(button.classList.contains('is-active'))));
  apply();
})();
