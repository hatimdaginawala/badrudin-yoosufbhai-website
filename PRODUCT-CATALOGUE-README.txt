PRODUCT CATALOGUE IMPLEMENTATION

What changed
- Rebuilt everest.html as a premium product listing page.
- Added 8 individual Everest ArteSeries product pages:
  Cascade, Lake & Hill, Ripple, Alpine, Diamond, Electra, Oceanic and Swirl.
- Added a JSON source of truth at data/products.json.
- Added shared catalogue styling in catalogue.css.
- Added catalogue.js for JSON-driven listing cards, image switching and image lightbox.
- Added SEO title, meta description, canonical URL and crawlable HTML for each product detail page.
- Optimised the 16 supplied product images to WebP and placed them in assets/products/everest/.
- Kept the existing site header/footer, existing pages, and latest homepage scroll animation files.

Folder layout
- data/products.json: product data and research metadata
- assets/products/everest/: the 16 optimised product images
- products/everest/: individual product detail pages
- catalogue.css: shared premium catalogue and detail page styling
- catalogue.js: shared product listing and gallery interactions

Product content research
- Official Everest ArteSeries page:
  https://www.everestind.com/boards-and-panels/arteseries-designer-ceilings-and-walls
- Official Everest ArteSeries brochure:
  https://www.everestind.com/public/boards-and-panels-assets/pdfs/Everest-ArteSeries-Designer-Ceilings-and-Walls-Brochure.pdf

Important verification note
The current Everest product webpage lists wall-lining dimensions as 2240 x 1220 mm at 6 mm thickness. The brochure lists 2440 x 1220 mm at 6 mm thickness. This conflict is disclosed on the product pages. Confirm the correct current size with Everest before quoting or ordering.

The technical table contains manufacturer-published range-level data. It does not imply that every texture has a separately tested or different technical specification.

Norisys and Magicrete
The data model and shared template are designed to support both brands. Their current pages have not been replaced in this update because the uploaded image set is for Everest only. Once their product images are supplied, their catalogue entries can be added to the same JSON structure and the same page design reused.

Image-set / manufacturer catalogue note
The uploaded image set contains Cascade, Lake & Hill, Ripple, Alpine, Diamond, Electra, Oceanic and Swirl. Everest's current product webpage lists eight textures and includes Wave; the official brochure also includes Alpine and identifies Wave as wall-lining-only. Wave has not been added as a product card because no Wave image was supplied.

Regenerating detail pages
After adding or editing product entries in data/products.json, run:
  python scripts/build-product-pages.py
The script generates static detail pages under products/<brand>/<product-id>.html using the shared layout. Add product image files under the appropriate assets/products/<brand>/ folder and reference those relative paths in the JSON.
