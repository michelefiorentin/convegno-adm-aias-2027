/* ==========================================================
   Area .hero interattiva: la mesh si piega attorno a un foro che segue
   il mouse (o il dito) in tutte le viste. Con data-tema="heatmap" sotto
   la mesh compare anche la mappa di tensione stile FEM.
   ========================================================== */
(function () {
  var hero = document.querySelector(".hero");
  if (!hero) return;
  var h = document.documentElement;

  var tela = document.createElement("canvas");
  tela.className = "heatmap";
  tela.setAttribute("aria-hidden", "true");
  hero.insertBefore(tela, hero.firstChild);

  var sonda = document.createElement("div");
  sonda.className = "sonda";
  sonda.setAttribute("aria-hidden", "true");
  hero.appendChild(sonda);

  var legenda = document.createElement("div");
  legenda.className = "legenda";
  legenda.setAttribute("aria-hidden", "true");
  legenda.innerHTML = '<span class="etichetta">Von Mises · MPa</span><i></i><span class="mono"><span>0</span><span>100</span><span>200</span></span>';
  hero.appendChild(legenda);

  /* Mesh dinamica: griglia con diagonali che si deforma attorno a un foro sotto il cursore */
  var NS = "http://www.w3.org/2000/svg";
  var reticolo = document.createElementNS(NS, "svg");
  reticolo.setAttribute("class", "reticolo");
  reticolo.setAttribute("aria-hidden", "true");
  var linee = document.createElementNS(NS, "path");
  var foro = document.createElementNS(NS, "circle");
  reticolo.appendChild(linee); reticolo.appendChild(foro);
  hero.insertBefore(reticolo, tela.nextSibling);
  hero.classList.add("mesh-viva");   /* nasconde la mesh fissa: senza JS resta quella */

  var ctx = tela.getContext("2d");
  var PASSO = 4;                       /* 1 pixel di calcolo ogni 4 pixel schermo */
  var MAX_MPA = 200;

  /* Colormap tipo "jet" morbida: blu → ciano → verde → giallo → arancio → rosso */
  var tappe = [[0, 37, 70, 190], [.22, 40, 150, 230], [.42, 60, 210, 200], [.58, 150, 225, 80], [.72, 245, 225, 60], [.86, 245, 140, 40], [1, 220, 40, 40]];
  var lut = new Uint8ClampedArray(256 * 3);
  for (var i = 0; i < 256; i++) {
    var v = i / 255, k = 1;
    while (k < tappe.length - 1 && tappe[k][0] < v) k++;
    var a = tappe[k - 1], b = tappe[k], f = (v - a[0]) / (b[0] - a[0]);
    for (var c = 0; c < 3; c++) lut[i * 3 + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * f;
  }

  /* Concentrazioni di tensione fisse (in frazioni dell'area) */
  var fisse = [
    { x: .80, y: .85, r: .16, a: .42 },
    { x: .97, y: .30, r: .12, a: .30 },
    { x: .58, y: .60, r: .18, a: .18 },
    { x: .30, y: .95, r: .14, a: .10 }
  ];

  var w = 0, hh = 0, cw = 0, ch = 0, img = null;
  var cursore = { x: -1, y: -1, tx: -1, ty: -1, forza: 0, obiettivo: 0 };
  var caldo = false, ciclo = 0, t0 = performance.now();
  var fermo = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function misura() {
    var r = hero.getBoundingClientRect();
    w = r.width; hh = r.height;
    cw = Math.max(1, Math.ceil(w / PASSO)); ch = Math.max(1, Math.ceil(hh / PASSO));
    tela.width = cw; tela.height = ch;
    img = ctx.createImageData(cw, ch);
    ultimo = "";
  }

  /* Valore del campo (0..1) in un punto in pixel schermo */
  function campo(px, py, t) {
    var s = 0, d = Math.max(w, hh);
    for (var j = 0; j < fisse.length; j++) {
      var q = fisse[j];
      var ox = Math.sin(t * .00025 + j * 1.7) * .02, oy = Math.cos(t * .0002 + j) * .02;
      /* coordinate normalizzate sulla larghezza, così le macchie restano rotonde */
      var dx = px / w - q.x - ox, dy = py / w - q.y * hh / w - oy;
      s += q.a * Math.exp(-(dx * dx + dy * dy) / (q.r * q.r));
    }
    if (cursore.forza > .001) {
      var rx = px - cursore.x, ry = py - cursore.y, rr = d * .11;
      s += cursore.forza * 1.05 * Math.exp(-(rx * rx + ry * ry) / (rr * rr));
      /* alone più largo: la tensione si "propaga" nel pezzo */
      s += cursore.forza * .2 * Math.exp(-(rx * rx + ry * ry) / (rr * rr * 6));
    }
    /* leggera increspatura lungo le diagonali della mesh */
    s += .04 * Math.sin((px + py) * .02) * Math.sin((px - py) * .017);
    /* saturazione morbida: i picchi sovrapposti non diventano un'unica macchia rossa */
    s = s < 0 ? 0 : 1 - Math.exp(-1.7 * s);
    return s > 1 ? 1 : s;
  }

  function disegna(t) {
    var dati = img.data, p = 0;
    for (var y = 0; y < ch; y++) {
      var py = (y + .5) * PASSO;
      for (var x = 0; x < cw; x++) {
        var v = campo((x + .5) * PASSO, py, t);
        var l = (v * 255) | 0;
        dati[p] = lut[l * 3]; dati[p + 1] = lut[l * 3 + 1]; dati[p + 2] = lut[l * 3 + 2]; dati[p + 3] = 255;
        p += 4;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  var MAGLIA = 56;   /* lato della maglia in pixel */
  var CAMPIONE = 5;  /* passo di campionamento lungo le linee, per piegarle */

  /* Sposta un punto lontano dal cursore: il centro finisce sul bordo del foro e le
     maglie vicine si addensano, come un infittimento attorno a un intaglio */
  function deforma(x, y, r) {
    if (r < .5) return [x, y];
    var dx = x - cursore.x, dy = y - cursore.y, d = Math.sqrt(dx * dx + dy * dy);
    var L = r * 1.7, spinta = r * Math.exp(-d / L);
    if (d < 1e-3) return [cursore.x + r, cursore.y];
    var k = (d + spinta) / d;
    return [cursore.x + dx * k, cursore.y + dy * k];
  }
  /* distanza del centro del foro dal tratto a–b */
  function distanzaTratto(a, b) {
    var vx = b[0] - a[0], vy = b[1] - a[1], l2 = vx * vx + vy * vy;
    var t = l2 ? ((cursore.x - a[0]) * vx + (cursore.y - a[1]) * vy) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    var dx = a[0] + vx * t - cursore.x, dy = a[1] + vy * t - cursore.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function f1(n) { return Math.round(n * 10) / 10; }
  function segmento(out, x0, y0, x1, y1, r) {
    var lung = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    var n = r < .5 ? 1 : Math.max(1, Math.ceil(lung / CAMPIONE));
    var prec = null;
    for (var i = 0; i <= n; i++) {
      var p = deforma(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, r);
      /* se il tratto attraverserebbe il foro, la linea si interrompe sul bordo */
      var salta = !prec || (r >= .5 && distanzaTratto(prec, p) < r * .97);
      out.push((salta ? "M" : "L") + f1(p[0]) + " " + f1(p[1]));
      prec = p;
    }
  }
  var ultimo = "";
  function disegnaMesh() {
    var r = Math.min(w, hh) * .12 * cursore.forza;
    var chiave = f1(cursore.x) + "," + f1(cursore.y) + "," + f1(r) + "," + w + "," + hh;
    if (chiave === ultimo) return;
    ultimo = chiave;
    var out = [], ox = (w % MAGLIA) - MAGLIA, oy = ((hh / 2) % MAGLIA) - MAGLIA;
    var nx = Math.ceil((w - ox) / MAGLIA) + 1, ny = Math.ceil((hh - oy) / MAGLIA) + 1;
    for (var j = 0; j <= ny; j++) segmento(out, ox, oy + j * MAGLIA, ox + nx * MAGLIA, oy + j * MAGLIA, r);
    for (var i = 0; i <= nx; i++) segmento(out, ox + i * MAGLIA, oy, ox + i * MAGLIA, oy + ny * MAGLIA, r);
    for (i = 0; i < nx; i++) for (j = 0; j < ny; j++) {
      var x = ox + i * MAGLIA, y = oy + j * MAGLIA;
      if ((i + j) % 2) segmento(out, x, y, x + MAGLIA, y + MAGLIA, r);
      else segmento(out, x + MAGLIA, y, x, y + MAGLIA, r);
    }
    linee.setAttribute("d", out.join(""));
    foro.setAttribute("cx", f1(cursore.x)); foro.setAttribute("cy", f1(cursore.y)); foro.setAttribute("r", f1(r));
  }

  function aggiornaSonda(t) {
    if (cursore.forza < .05 || cursore.tx < 0) { sonda.style.opacity = 0; return; }
    var v = campo(cursore.tx, cursore.ty, t);
    sonda.style.opacity = Math.min(1, cursore.forza * 1.4);
    var sx = cursore.tx + 16, sy = cursore.ty + 16;
    if (sx + sonda.offsetWidth > w - 8) sx = cursore.tx - 16 - sonda.offsetWidth;
    if (sy + sonda.offsetHeight > hh - 8) sy = cursore.ty - 16 - sonda.offsetHeight;
    sonda.style.transform = "translate(" + sx + "px," + sy + "px)";
    sonda.textContent = "σ " + Math.round(v * MAX_MPA) + " MPa";
  }

  function passo(ora) {
    var k = fermo ? 1 : .18;
    if (cursore.tx >= 0) {
      if (cursore.x < 0) { cursore.x = cursore.tx; cursore.y = cursore.ty; }
      cursore.x += (cursore.tx - cursore.x) * k;
      cursore.y += (cursore.ty - cursore.y) * k;
    }
    cursore.forza += (cursore.obiettivo - cursore.forza) * (fermo ? 1 : .08);
    var t = fermo ? 0 : ora - t0;
    if (caldo) { disegna(t); aggiornaSonda(t); }
    disegnaMesh();
    ciclo = requestAnimationFrame(passo);
  }

  function posizione(e) {
    var r = hero.getBoundingClientRect();
    cursore.tx = e.clientX - r.left; cursore.ty = e.clientY - r.top;
    cursore.obiettivo = 1;
  }
  hero.addEventListener("pointermove", posizione);
  hero.addEventListener("pointerdown", posizione);
  hero.addEventListener("pointerleave", function () { cursore.obiettivo = 0; });

  function controllaTema() {
    caldo = h.getAttribute("data-tema") === "heatmap";
    if (!caldo) sonda.style.opacity = 0;
  }
  new MutationObserver(controllaTema).observe(h, { attributes: true, attributeFilter: ["data-tema"] });
  /* il riquadro cambia altezza anche senza resize della finestra (es. quando arriva il font del titolo) */
  if (window.ResizeObserver) new ResizeObserver(misura).observe(hero);
  else window.addEventListener("resize", misura);
  controllaTema();
  misura();
  ciclo = requestAnimationFrame(passo);
})();
