// main.js - manejo global (tema, navegación)
document.addEventListener("DOMContentLoaded", () => {
  const btn = document.getElementById("themeBtn");
  const icon = document.getElementById("themeIcon");
  const label = document.getElementById("themeLabel");

  function applyTheme(t) {
    document.body.classList.remove("light", "dark");
    document.body.classList.add(t);
    icon.textContent = t === "light" ? "🌞" : "🌙";
    label.textContent = t === "light" ? "Claro" : "Oscuro";
    localStorage.setItem("theme", t);
  }

  const stored = localStorage.getItem("theme") || "light";
  applyTheme(stored);

  if (btn) {
    btn.addEventListener("click", () => {
      applyTheme(document.body.classList.contains("light") ? "dark" : "light");
    });
  }
});
