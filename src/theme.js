// Läuft vor dem ersten Zeichnen, damit das Farbschema nicht umspringt.
(function () {
  var t = localStorage.getItem('fbl-theme') || 'dark';
  var light = t === 'light' || (t === 'auto' && matchMedia('(prefers-color-scheme: light)').matches);
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  var m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = light ? '#ffffff' : '#000000';
})();
