// Load a Sketchfab model only when the visitor asks for it (no third-party request before the click)
document.querySelectorAll("button[data-model]").forEach(function (btn) {
  btn.addEventListener("click", function () {
    var box = document.createElement("div"), f = document.createElement("iframe");
    box.className = "viewer";
    f.src = "https://sketchfab.com/models/" + btn.dataset.model + "/embed?autostart=1&dnt=1&ui_theme=dark";
    f.title = btn.dataset.title;
    f.allow = "autoplay; fullscreen; xr-spatial-tracking";
    f.allowFullscreen = true;
    box.appendChild(f);
    btn.closest(".m3, .star .wrap").appendChild(box); btn.remove();
    f.focus({ preventScroll: true }); box.scrollIntoView({ block: "center" });
  });
});
// Opening video: plays unless the visitor prefers reduced motion or saves data; can be paused
(function () {
  var v = document.getElementById("sim"), b = document.getElementById("motion");
  if (!v) return;
  function label() { b.textContent = v.paused ? "Play video" : "Pause video"; }
  v.addEventListener("play", label); v.addEventListener("pause", label); label();
  b.addEventListener("click", function () { v.paused ? v.play() : v.pause(); });
  var save = navigator.connection && navigator.connection.saveData;
  if (!save && !matchMedia("(prefers-reduced-motion: reduce)").matches) v.play().catch(label);
})();
// Build the e-mail link in the browser, to limit address harvesting
document.querySelectorAll("[data-mail]").forEach(function (el) {
  var a = document.createElement("a"), m = "salvatore.orlando" + "@" + "inaf.it";
  a.href = "mailto:" + m; a.textContent = m; el.replaceChildren(a);
});
