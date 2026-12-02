(() => {
  const id=document.body.dataset.productId;
  const $=key=>document.getElementById(key);
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const imagePath=p=>'../../'+(p.image||'assets/norisys/norisys-cover-switch-panel.jpeg');
  fetch('../../data/norisys-products.json').then(r=>{if(!r.ok)throw new Error('Could not load Norisys product data');return r.json();}).then(data=>{
    const p=(data.products||[]).find(x=>x.id===id);
    if(!p)throw new Error('Product record not found');
    const series=data.seriesInfo?.[p.series]||{};
    const categoryDescription=data.categoryDescriptions?.[p.series]?.[p.category]||p.name;
    document.title=`${p.name} | Norisys ${p.series} | Badrudin Yoosufbhai & Company`;
    $('nr-detail-category').textContent=p.category;
    $('nr-detail-kicker').textContent=`NORISYS ${p.series} SERIES · ${p.category}`;
    $('nr-detail-title').textContent=p.name;
    $('nr-detail-intro').textContent=categoryDescription;
    $('nr-detail-series').textContent=`${p.series} SERIES`;
    $('nr-detail-family').textContent=`FAMILY CODE ${p.baseCode}`;
    $('nr-detail-image').src=imagePath(p);
    $('nr-detail-image').alt=`${p.name} — Norisys ${p.series} Series`;
    $('nr-detail-image-caption').textContent=`NORISYS · ${p.series} SERIES`;
    $('nr-detail-description-title').textContent=p.name;
    $('nr-detail-description').textContent=categoryDescription;
    $('nr-detail-series-title').textContent=series.title||`${p.series} Series`;
    $('nr-detail-series-description').textContent=series.description||series.summary||'';
    $('nr-detail-base-code').textContent=p.baseCode;
    $('nr-detail-finish-count').textContent=String((p.finishes||[]).length);
    $('nr-detail-variant-count').textContent=String((p.variants||[]).length);
    $('nr-detail-pages').textContent=(p.brochurePages||[]).map(n=>`p. ${n}`).join(', ')||'See brochure';
    $('nr-detail-variants').innerHTML=(p.variants||[]).map(v=>`<tr><td><b>${esc(v.code)}</b></td><td>${esc(v.finish||'Not specified')}</td><td>${v.brochurePage}</td></tr>`).join('')||'<tr><td colspan="3">No variant details listed.</td></tr>';
    const engineering=[
      ['Materials',series.materials],
      ['Design & engineering',series.engineering],
      ['Applications',series.applications]
    ].filter(x=>x[1]);
    $('nr-detail-engineering').innerHTML=engineering.map(([heading,content])=>`<article><span>NORISYS ${esc(p.series)}</span><h3>${esc(heading)}</h3><p>${esc(content)}</p></article>`).join('');
    const related=(data.products||[]).filter(x=>x.id!==p.id&&x.series===p.series&&(x.category===p.category||x.category!==p.category)).slice(0,4);
    $('nr-related-products').innerHTML=related.map(x=>`<a class="nr-related-card" href="${encodeURIComponent(x.id)}.html"><img src="${imagePath(x)}" alt="${esc(x.name)}" loading="lazy"><span>${esc(x.category)}</span><b>${esc(x.name)}</b><small>View product ↗</small></a>`).join('');
    const message=`Hello, I would like to enquire about Norisys ${p.series} ${p.name}. Catalogue family code: ${p.baseCode}. Please confirm the available variants and product details.`;
    $('nr-detail-enquire').href=`https://wa.me/919879524860?text=${encodeURIComponent(message)}`;
  }).catch(error=>{
    console.error(error);
    $('nr-detail-title').textContent='Product information unavailable';
    $('nr-detail-intro').textContent='Please return to the Norisys catalogue or contact our team for assistance.';
  });
})();
