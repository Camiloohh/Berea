// Aplica tema, idioma y tamaño de letra antes del primer pintado para evitar parpadeos.
try {
  var p = JSON.parse(localStorage.getItem('prefs') || '{}'), d = document.documentElement
  if (p.theme === 'light' || p.theme === 'dark') d.dataset.theme = p.theme
  d.className = 'js' // oculta el texto pensado para quien no tiene JavaScript
  d.lang = p.lang || d.dataset.lang || (/^es/i.test(navigator.language) ? 'es' : 'en')
} catch (e) {}
