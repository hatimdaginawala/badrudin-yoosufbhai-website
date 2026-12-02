#!/usr/bin/env python3
"""Generate crawlable product detail pages from data/products.json.
Run from the website root: python scripts/build-product-pages.py
"""
from pathlib import Path
import json, html, re

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads((ROOT / "data" / "products.json").read_text(encoding="utf-8"))
LISTING = (ROOT / "everest.html").read_text(encoding="utf-8")
HEADER = LISTING[LISTING.index('    <div class="topbar">'):LISTING.index('<main>')]
FOOTER = LISTING[LISTING.index('    <footer class="footer">'):LISTING.index('<script src="script.js"></script>')]

def esc(value):
    return html.escape(str(value), quote=True)

def prefix_relative_paths(fragment, prefix="../../"):
    return re.sub(
        r'\b(href|src)="(?![a-zA-Z][a-zA-Z0-9+.-]*:|/|#)([^"]+)"',
        lambda m: f'{m.group(1)}="{prefix}{m.group(2)}"',
        fragment,
    )

for brand_slug, brand in DATA.get("brands", {}).items():
    products = brand.get("products", [])
    for product in products:
        slug = product["id"]
        out_dir = ROOT / "products" / brand_slug
        out_dir.mkdir(parents=True, exist_ok=True)
        images = product.get("images", [])
        if not images:
            continue
        first_image = images[0]
        thumbs = "".join(
            f'<button class="product-gallery-thumb" type="button" data-product-thumb data-src="../../{esc(img)}" '
            f'aria-pressed="{"true" if i == 0 else "false"}" aria-label="View {esc(product["name"])} image {i+1}">'
            f'<img src="../../{esc(img)}" alt="{esc(product["name"])} product image {i+1}" loading="lazy"></button>'
            for i, img in enumerate(images)
        )
        features = "".join(f"<li>{esc(item)}</li>" for item in product.get("features", []))
        applications = "".join(f"<li>{esc(item)}</li>" for item in product.get("applications", []))
        specs = "".join(
            f'<tr><th scope="row">{esc(row[0])}</th><td>{esc(row[1])}</td></tr>'
            for row in product.get("specifications", [])
        )
        docs = "".join(
            f'<a href="{esc(item["url"])}" target="_blank" rel="noopener">{esc(item["label"])} ↗</a>'
            for item in product.get("documents", [])
        )
        document_urls = {item.get("url") for item in product.get("documents", [])}
        unique_sources = [url for url in product.get("sources", []) if url not in document_urls]
        sources = "".join(
            f'<a href="{esc(url)}" target="_blank" rel="noopener">Manufacturer source ↗</a>'
            for url in unique_sources[:2]
        )
        related = [item for item in products if item["id"] != slug][:4]
        related_html = "".join(
            f'<a class="product-related-card" href="{item["id"]}.html">'
            f'<img src="../../{esc(item["images"][0])}" alt="{esc(item["name"])} product image" loading="lazy">'
            f'<span>{esc(item["name"])}</span></a>'
            for item in related if item.get("images")
        )
        message = f"Hello, I would like to enquire about {product['brand']} {product['name']}."
        import urllib.parse
        wa = "https://wa.me/919879524860?text=" + urllib.parse.quote(message)
        title = f"{product['name']} | {product.get('series', product['brand'])} | Badrudin Yoosufbhai & Company"
        description = product.get("description", "")[:155]
        header = prefix_relative_paths(HEADER)
        footer = prefix_relative_paths(FOOTER)
        page = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#920020"><meta name="description" content="{esc(description)}">
<title>{esc(title)}</title><link rel="icon" href="../../assets/favicon.png">
<link rel="stylesheet" href="../../styles.css"><link rel="stylesheet" href="../../catalogue.css"></head>
<body>
{header}
<main><div class="product-detail-wrap">
<nav class="product-breadcrumb" aria-label="Breadcrumb"><a href="../../index.html">Home</a> / <a href="../../{esc(brand_slug)}.html">{esc(product['brand'])}</a> / <span>{esc(product['name'])}</span></nav>
<section class="product-detail-grid" aria-labelledby="product-title">
<div class="product-gallery"><button class="product-gallery-main" type="button" aria-label="Enlarge {esc(product['name'])} product image"><img src="../../{esc(first_image)}" alt="{esc(product['brand'])} {esc(product['name'])} product image" data-product-main-image></button><div class="product-gallery-thumbs">{thumbs}</div></div>
<div class="product-info"><div class="product-eyebrow">{esc(product['brand'])} · {esc(product.get('series', 'Product range'))}</div>
<h1 id="product-title">{esc(product['name'])}</h1><div class="product-series">{esc(product.get('category', ''))}</div>
<p class="product-lead">{esc(product.get('description', ''))}</p>
<div class="product-note">{esc(product.get('designNote', ''))}</div>
<div class="product-meta-strip"><span>{esc(product.get('category', 'Product'))}</span><span>Product information</span></div>
<div class="product-actions"><a class="btn red" href="{esc(wa)}" target="_blank" rel="noopener">Enquire about this product ↗</a><a class="btn outline" href="../../contact.html">Contact us</a></div></div>
</section></div>
<section class="product-content-section"><div class="wrap"><div class="product-content-grid"><div><div class="eyebrow">01 / PRODUCT OVERVIEW</div><h2>Designed for<br><em>your project.</em></h2></div><div class="product-content-copy"><p>{esc(product.get('description', ''))}</p><ul class="product-feature-list">{features}</ul></div></div></div></section>
<section class="product-content-section"><div class="wrap"><div class="product-content-grid"><div><div class="eyebrow">02 / APPLICATIONS</div><h2>Where it<br><em>can be used.</em></h2></div><div class="product-content-copy"><ul class="product-feature-list">{applications}</ul></div></div></div></section>
<section class="product-content-section"><div class="wrap"><div class="product-content-grid"><div><div class="eyebrow">03 / TECHNICAL DATA</div><h2>Published<br><em>specifications.</em></h2><p class="product-disclaimer">Specifications shown are taken from the cited manufacturer sources. Check product variant, revision and application before procurement.</p></div><div class="product-content-copy"><table class="product-spec-table"><tbody>{specs}</tbody></table><div class="product-disclaimer">{esc(product.get("technicalNote", "Product availability, dimensions, performance and installation requirements should be confirmed with the manufacturer or authorised supplier before ordering."))}</div><div class="product-source-links">{docs}{sources}</div></div></div></div></section>
<section class="product-content-section"><div class="wrap"><div class="eyebrow">04 / EXPLORE MORE</div><div class="section-head"><h2>More from<br><em>{esc(product['brand'])}.</em></h2><p>Explore other products in this brand catalogue.</p></div><div class="product-related-grid">{related_html}</div></div></section>
</main>
{footer}
<div class="product-lightbox" aria-hidden="true"><button type="button" aria-label="Close image">×</button><img src="" alt="Enlarged product image"></div>
<script src="../../script.js"></script><script src="../../catalogue.js"></script></body></html>'''
        (out_dir / f"{slug}.html").write_text(page, encoding="utf-8")
        print(f"Generated products/{brand_slug}/{slug}.html")
