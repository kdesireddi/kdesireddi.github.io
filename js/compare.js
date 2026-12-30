// The before-and-after slider. Without this script the page shows only the reviewed drawing.
document.querySelectorAll(".compare").forEach((box) => {
  const sheets = box.querySelector(".sheets-two"), range = box.querySelector("input");
  range.addEventListener("input", () => {
    sheets.style.setProperty("--at", range.value + "%");
    sheets.querySelector(".after-tag").hidden = range.value < 18;
    sheets.querySelector(".before-tag").hidden = range.value > 82;
  });
  box.hidden = false;
});
