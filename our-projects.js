(() => {
  const galleries = {
    "al-jamea": [
      ["assets/projects/al-jamea-tus-saifiyah/al-jamea-tus-saifiyah-01.jpg", "Al Jamea-Tus-Saifiyah University · Surat"],
      ["assets/projects/al-jamea-tus-saifiyah/al-jamea-tus-saifiyah-02.jpg", "Al Jamea-Tus-Saifiyah University · Surat"],
      ["assets/projects/al-jamea-tus-saifiyah/al-jamea-tus-saifiyah-03.jpg", "Al Jamea-Tus-Saifiyah University · Surat"],
      ["assets/projects/al-jamea-tus-saifiyah/al-jamea-tus-saifiyah-04.jpg", "Al Jamea-Tus-Saifiyah University · Surat"]
    ],
    "gujarat-heera-bourse": [
      ["assets/projects/gujarat-heera-bourse/gujarat-heera-bourse-01.webp", "Gujarat Heera Bourse · Ichchhpur, Surat"],
      ["assets/projects/gujarat-heera-bourse/gujarat-heera-bourse-02.webp", "Gujarat Heera Bourse · Ichchhpur, Surat"],
      ["assets/projects/gujarat-heera-bourse/gujarat-heera-bourse-03.webp", "Gujarat Heera Bourse · Ichchhpur, Surat"]
    ],
    "central-business-hub": [
      ["assets/projects/central-business-hub/central-business-hub-01.webp", "Central Business Hub · Surat"],
      ["assets/projects/central-business-hub/central-business-hub-02.webp", "Central Business Hub · Surat"]
    ],
    "vama-hospital": [
      ["assets/projects/vama-hospital/vama-hospital-01.webp", "Vama Hospital · Piplod, Surat"],
      ["assets/projects/vama-hospital/vama-hospital-02.webp", "Vama Hospital · Piplod, Surat"],
      ["assets/projects/vama-hospital/vama-hospital-03.webp", "Vama Hospital · Piplod, Surat"]
    ],
    "restaurant-cafe": [
      ["assets/projects/restaurant-cafe/restaurant-cafe-01.jpg", "Restaurant & Café · Location to be confirmed"],
      ["assets/projects/restaurant-cafe/restaurant-cafe-02.jpg", "Restaurant & Café · Location to be confirmed"],
      ["assets/projects/restaurant-cafe/restaurant-cafe-03.jpg", "Restaurant & Café · Location to be confirmed"]
    ],
    "warehouse": [
      ["assets/projects/warehouse/warehouse-01.jpg", "Warehouse Facility · Location to be confirmed"],
      ["assets/projects/warehouse/warehouse-02.jpg", "Warehouse Facility · Location to be confirmed"],
      ["assets/projects/warehouse/warehouse-03.jpg", "Warehouse Facility · Location to be confirmed"]
    ]
  };

  const modal = document.getElementById("opjLightbox");
  if (!modal) return;
  const image = modal.querySelector("figure img");
  const caption = modal.querySelector("figcaption");
  const counter = modal.querySelector(".opj-lightbox-count");
  let activeGallery = "";
  let activeIndex = 0;

  function show(index) {
    const items = galleries[activeGallery];
    if (!items || !items.length) return;
    activeIndex = (index + items.length) % items.length;
    image.src = items[activeIndex][0];
    image.alt = items[activeIndex][1];
    caption.textContent = items[activeIndex][1];
    counter.textContent = `${String(activeIndex + 1).padStart(2, "0")} / ${String(items.length).padStart(2, "0")}`;
  }

  function open(gallery, index = 0) {
    if (!galleries[gallery]) return;
    activeGallery = gallery;
    show(index);
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    modal.querySelector(".opj-lightbox-close").focus();
  }

  function close() {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  document.querySelectorAll(".opj-photo").forEach((button) => {
    button.addEventListener("click", () => {
      const gallery = button.closest(".opj-gallery").dataset.gallery;
      open(gallery, Number(button.dataset.index || 0));
    });
  });
  document.querySelectorAll(".opj-view-gallery").forEach((button) => {
    button.addEventListener("click", () => open(button.dataset.gallery, 0));
  });

  modal.querySelector(".opj-lightbox-close").addEventListener("click", close);
  modal.querySelector(".opj-lightbox-prev").addEventListener("click", () => show(activeIndex - 1));
  modal.querySelector(".opj-lightbox-next").addEventListener("click", () => show(activeIndex + 1));
  modal.addEventListener("click", (event) => {
    if (event.target === modal) close();
  });
  document.addEventListener("keydown", (event) => {
    if (!modal.classList.contains("is-open")) return;
    if (event.key === "Escape") close();
    if (event.key === "ArrowLeft") show(activeIndex - 1);
    if (event.key === "ArrowRight") show(activeIndex + 1);
  });
})();
