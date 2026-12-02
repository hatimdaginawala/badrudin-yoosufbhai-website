(() => {
  const $ = id => document.getElementById(id);
  const grid = $('nr-products');
  if (!grid) return;
  const search = $('nr-search');
  const categorySelect = $('nr-category');
  const finishSelect = $('nr-finish');
  const sortSelect = $('nr-sort');
  const summary = $('nr-filter-summary');
  const totalCount = $('nr-total-count');
  const prev = $('nr-prev');
  const next = $('nr-next');
  const pageLabel = $('nr-page-label');
  const PAGE_SIZE = 24;
  let allProducts=[], activeSeries='all', activeCategory='all', activeFinish='all', query='', sort='recommended', page=1;
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function fillSelect(select,values,label){
    const previous=select.value;
    select.innerHTML=`<option value="all">${label}</option>`+values.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('');
    if(values.includes(previous))select.value=previous;
  }
  function populateFilters(){
    const scoped=allProducts.filter(p=>activeSeries==='all'||p.series===activeSeries||p.series==='Shared');
    const cats=[...new Set(scoped.map(p=>p.category))].sort((a,b)=>a.localeCompare(b));
    const finishes=[...new Set(scoped.flatMap(p=>p.finishes||[]))].sort((a,b)=>a.localeCompare(b));
    fillSelect(categorySelect,cats,'All categories');fillSelect(finishSelect,finishes,'All finishes');
    if(!cats.includes(activeCategory))activeCategory='all';
    if(!finishes.includes(activeFinish))activeFinish='all';
    categorySelect.value=activeCategory;finishSelect.value=activeFinish;
  }
  function matches(p){
    if(activeSeries!=='all'&&p.series!==activeSeries&&p.series!=='Shared')return false;
    if(activeCategory!=='all'&&p.category!==activeCategory)return false;
    if(activeFinish!=='all'&&!(p.finishes||[]).includes(activeFinish))return false;
    if(query){
      const text=[p.name,p.baseCode,p.category,p.series,...(p.variants||[]).flatMap(v=>[v.code,v.finish])].join(' ').toLowerCase();
      if(!text.includes(query))return false;
    }
    return true;
  }
  function results(){
    const out=allProducts.filter(matches);
    if(sort==='az')out.sort((a,b)=>a.name.localeCompare(b.name));
    if(sort==='za')out.sort((a,b)=>b.name.localeCompare(a.name));
    return out;
  }
  function render(){
    const items=results(), pages=Math.max(1,Math.ceil(items.length/PAGE_SIZE));
    page=Math.min(page,pages);
    const visible=items.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE);
    totalCount.textContent=items.length.toLocaleString('en-IN');
    summary.textContent=`${items.length.toLocaleString('en-IN')} product models · ${activeSeries==='all'?'All series':activeSeries+' series'}${activeCategory!=='all'?' · '+activeCategory:''}${activeFinish!=='all'?' · '+activeFinish:''}${query?' · Search: '+query:''}`;
    pageLabel.textContent=`Page ${page} of ${pages}`;prev.disabled=page<=1;next.disabled=page>=pages;
    if(!visible.length){grid.innerHTML='<div class="nr-no-results">No matching products. Try a different category, finish or search term.</div>';return;}
    grid.innerHTML=visible.map(p=>{
      const image=p.image||'assets/norisys/norisys-cover-switch-panel.jpeg';
      const description=(p.name||'').length>80?p.name.slice(0,77)+'…':p.name;
      const href=`products/norisys/${encodeURIComponent(p.id)}.html`;
      return `<article class="nr-product-card"><a class="nr-product-open" href="${href}" aria-label="View ${esc(p.name)} details">
        <span class="nr-card-image"><img src="${esc(image)}" alt="${esc(p.name)} from Norisys ${esc(p.series)}" loading="lazy"><span class="nr-card-series">${esc(p.series)}</span><span class="nr-card-category">${esc(p.category)}</span></span>
        <span class="nr-card-body"><span class="nr-card-code">${esc(p.baseCode)} · ${(p.variants||[]).length} variant${(p.variants||[]).length===1?'':'s'}</span>
        <strong>${esc(p.name)}</strong><span class="nr-card-description">${esc(description)}</span>
        <span class="nr-card-foot"><span>View product details</span><b>↗</b></span></span></a></article>`;
    }).join('');
  }
  function setSeries(series){
    activeSeries=series;page=1;
    document.querySelectorAll('[data-series]').forEach(b=>{const active=b.dataset.series===series;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
    populateFilters();render();
  }
  function clearFilters(){activeSeries='all';activeCategory='all';activeFinish='all';query='';sort='recommended';page=1;search.value='';sortSelect.value='recommended';setSeries('all');}
  document.querySelectorAll('[data-series]').forEach(b=>b.addEventListener('click',()=>setSeries(b.dataset.series)));
  document.querySelectorAll('[data-jump-series]').forEach(a=>a.addEventListener('click',()=>setSeries(a.dataset.jumpSeries)));
  categorySelect.addEventListener('change',()=>{activeCategory=categorySelect.value;page=1;render();});
  finishSelect.addEventListener('change',()=>{activeFinish=finishSelect.value;page=1;render();});
  search.addEventListener('input',()=>{query=search.value.trim().toLowerCase();page=1;render();});
  sortSelect.addEventListener('change',()=>{sort=sortSelect.value;page=1;render();});
  $('nr-clear').addEventListener('click',clearFilters);
  prev.addEventListener('click',()=>{page=Math.max(1,page-1);render();});
  next.addEventListener('click',()=>{page+=1;render();});
  fetch('data/norisys-products.json').then(r=>{if(!r.ok)throw new Error(`Catalogue data request failed (${r.status})`);return r.json();}).then(json=>{
    allProducts=json.products||[];populateFilters();render();
    const info=$('nr-engineering-details');
    info.innerHTML=Object.entries(json.seriesInfo||{}).map(([series,s])=>`
      <article><span>${esc(series)} SERIES · MATERIALS</span><h4>${esc(s.title||series)}</h4><p>${esc(s.materials||'')}</p></article>
      <article><span>${esc(series)} SERIES · ENGINEERING</span><h4>Construction & performance</h4><p>${esc(s.engineering||'')}</p></article>
      <article><span>${esc(series)} SERIES · APPLICATIONS</span><h4>Product range</h4><p>${esc(s.applications||s.description||'')}</p></article>
    `).join('');
  }).catch(error=>{console.error(error);grid.innerHTML='<div class="nr-no-results">The Norisys catalogue data could not be loaded. Check the data folder and open the website through a web server.</div>';totalCount.textContent='—';});
})();
