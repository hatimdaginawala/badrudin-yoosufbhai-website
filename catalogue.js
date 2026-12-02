/* Brand product catalogue: JSON-driven listing and shared gallery interactions. */
(async function(){
  const grid=document.querySelector('[data-brand-catalogue]');
  if(!grid) return;
  const brand=grid.dataset.brandCatalogue;
  try {
    const response=await fetch('data/products.json');
    if(!response.ok) throw new Error('Could not load product catalogue');
    const data=await response.json();
    const config=data.brands?.[brand];
    const products=config?.products||[];
    const count=document.getElementById('catalogue-count');
    if(count) count.textContent=`${products.length} ${products.length===1?'product':'designs'}`;
    if(!products.length){grid.innerHTML='<div class="product-empty">Product information is being prepared. Please contact our team for the current range.</div>';return;}
    grid.innerHTML=products.map((p,i)=>{
      const img=p.images?.[0]||'assets/hero-building.jpg';
      const href=`products/${brand}/${p.id}.html`;
      return `<article class="product-card"><a class="product-card-link" href="${href}">
        <span class="product-card-media"><img src="${img}" alt="${p.name} Everest ArteSeries surface texture" loading="lazy"><span class="product-card-index">${String(i+1).padStart(2,'0')}</span></span>
        <div class="product-card-body"><span class="product-card-kicker">${p.category||p.series||brand}</span><h3>${p.name}</h3><p>${p.tagline||p.description||''}</p><span class="product-card-cta"><span>Explore product</span><span>↗</span></span></div>
      </a></article>`;
    }).join('');
  } catch(error) {
    grid.innerHTML='<div class="product-empty">The product catalogue could not be loaded. Please refresh the page or contact our team.</div>';
    console.error(error);
  }
})();

document.addEventListener('DOMContentLoaded',()=>{
  const main=document.querySelector('[data-product-main-image]');
  if(!main) return;
  document.querySelectorAll('[data-product-thumb]').forEach(btn=>btn.addEventListener('click',()=>{
    const src=btn.dataset.src;
    if(src) main.src=src;
    document.querySelectorAll('[data-product-thumb]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  }));
  const lightbox=document.querySelector('.product-lightbox');
  const lightboxImage=lightbox?.querySelector('img');
  const close=()=>{lightbox?.classList.remove('is-open');lightbox?.setAttribute('aria-hidden','true');document.body.style.overflow='';};
  main.addEventListener('click',()=>{if(!lightbox||!lightboxImage)return;lightboxImage.src=main.src;lightbox.classList.add('is-open');lightbox.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';});
  lightbox?.querySelector('button')?.addEventListener('click',close);
  lightbox?.addEventListener('click',e=>{if(e.target===lightbox)close();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
});

document.addEventListener('DOMContentLoaded',()=>{
  document.querySelector('.premium-zoom')?.addEventListener('click',()=>{
    document.querySelector('[data-product-main-image]')?.click();
  });
});
