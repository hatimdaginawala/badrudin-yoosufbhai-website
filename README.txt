badrudin yoosufbhai & company — UPDATED MULTI-PAGE WEBSITE
========================================================

START
Open index.html. Static HTML/CSS/JavaScript; no Node.js, database or build process required.

MAIN PAGES
- index.html — Homepage, brands, solutions, customer testimonials and BNI recognition
- about.html — Company history and overview
- contact.html — Contact details and enquiries
- brands.html — Brand directory
- everest.html — Everest product range and brochures
- norisys.html — Norisys CUBE and SQUARE switch ranges and price list
- magicrete.html — AAC blocks and walling brochure
- solutions.html — Animated solutions directory
- brochures.html — Combined manufacturer document library

SOLUTION DETAIL PAGES
- solution-roofing.html
- solution-ceilings.html
- solution-cladding.html
- solution-flooring.html
- solution-walls.html
- solution-steel-buildings.html

ASSETS
- assets/ contains original website imagery
- brochures/ contains Everest brochures, AAC walling brochure, company profile and Norisys CUBE & SQUARE price list
- testimonials/ contains six customer testimonial photographs supplied by the client
- certificates/ contains two BNI Greater Surat recognition certificate photographs

IMPORTANT CERTIFICATE NOTE
The two certificate photographs supplied are BNI Greater Surat recognition certificates: (1) BNI Falcon Leadership Team / Secretary Treasurer, April–September 2026; and (2) BNI Falcon Givers Circle recognition, 31 October 2026. They are shown as professional recognition, not manufacturer authorisation certificates. If separate Everest/Norisys/Magicrete authorisation certificates are available, add them before making manufacturer-authorised-distributor claims.

The AAC brochure supplied is a general AAC walling solutions document. Confirm that it is the current Magicrete-branded edition before publishing manufacturer-specific specifications or warranty claims. Product application notes are indicative. Confirm technical specifications, approvals, warranties, installation requirements, pricing and availability with the manufacturer and project professionals.

DEPLOYMENT
Upload the complete folder to public_html, preserving assets/, brochures/, testimonials/ and certificates/. Google Fonts load online; system fallbacks are included.

CSS REPAIR (25 NOV 2026)
------------------------
The Everest page stylesheet was repaired. Product image links are now block-level elements with explicit image dimensions; product cards use consistent flex layout; desktop/tablet/mobile grids and navigation dropdown behaviour are defined in the final CSS override section.


PRODUCT CATALOGUE UPDATE

Everest product catalogue:
- The Everest listing is driven by data/products.json.
- Individual, crawlable product pages are generated under products/everest/.
- Each product page uses the same shared layout and catalogue.css styling.
- catalogue.js loads the product cards from JSON and controls the image gallery/lightbox.
- To add a product: add its data object to data/products.json, add its images under assets/products/everest/, then run scripts/build-product-pages.py to regenerate the static detail pages.

Research sources used for Everest ArteSeries:
- https://www.everestind.com/boards-and-panels/arteseries-designer-ceilings-and-walls
- https://www.everestind.com/public/boards-and-panels-assets/pdfs/Everest-ArteSeries-Designer-Ceilings-and-Walls-Brochure.pdf

Important specification note:
Everest's current product webpage and brochure show different wall-lining board lengths (2240 mm vs 2440 mm). The product pages disclose this difference and advise confirming the correct size before ordering. Published specifications are range-level, not independently verified for every texture.
