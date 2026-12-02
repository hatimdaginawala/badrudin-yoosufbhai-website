BUILDING SOLUTIONS + BROCHURES PAGE REFRESH

Files:
- solutions.html: refreshed building solutions page
- brochures.html: refreshed searchable brochure/document library
- pages-enhancements.css: page-specific responsive styling for both pages
- pages-enhancements.js: search and brand filters for the brochure library

Installation:
1. Back up your current solutions.html and brochures.html.
2. Replace them with the supplied versions.
3. Copy pages-enhancements.css and pages-enhancements.js into the website root.
4. Keep your existing styles.css, script.js, building.js, assets/, models/, and brochures/ folders.
5. Keep the existing assets/models/office-cutaway.glb file at the path expected by building.js.
6. The brochure links retain the filenames and relative paths from your supplied page. Confirm each PDF exists in brochures/.
7. Test via Live Server, XAMPP, or your web host, not file://.

The solutions page preserves the existing building.js canvas IDs, stage data indices, panel data indices, and model path. The brochures page keeps the existing PDF filenames and adds search plus brand filters.
