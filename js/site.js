// Image slots: if the file exists, show it and hide the placeholder.
// If it does not exist yet, remove the broken image so the placeholder shows.
document.querySelectorAll(".shot .photo").forEach((photo) => {
  const img = photo.matches("img") ? photo : photo.querySelector("img");
  const slot = photo.closest(".shot");
  const loaded = () => slot.classList.add("loaded");
  const missing = () => photo.remove();

  if (img.complete && img.naturalWidth > 0) loaded();
  else {
    img.addEventListener("load", loaded);
    img.addEventListener("error", missing);
    // Catches files that already failed before this script ran.
    if (img.complete) missing();
  }
});

// Project pages: highlight the section being read in the side menu.
const tocLinks = [...document.querySelectorAll(".toc a")];
if (tocLinks.length) {
  const sections = tocLinks.map((a) => document.querySelector(a.hash));
  const update = () => {
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    let current = 0;
    sections.forEach((s, i) => {
      if (s.getBoundingClientRect().top < innerHeight * 0.35) current = i;
    });
    if (atEnd) current = sections.length - 1;
    tocLinks.forEach((a, i) => {
      if (i === current) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  };
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
}
