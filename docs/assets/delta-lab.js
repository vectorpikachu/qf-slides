(() => {
  // Standard normal CDF via the series for (Phi(z) - 1/2) / phi(z).
  function normalCDF(z) {
    if (Math.abs(z) >= 8.3) return z > 0 ? 1 : 0;
    let sum = z, term = z;
    for (let n = 3; n < 301; n += 2) {
      term *= z * z / n;
      sum += term;
      if (Math.abs(term) < 1e-16 * Math.abs(sum)) break;
    }
    return Math.min(1, Math.max(0, .5 + sum * Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI)));
  }

  // 30-day European call, Actual/365 Fixed, r = q = 0.
  function delta(price, elapsed) {
    const vol = .2 * Math.sqrt((30 - elapsed) / 365);
    return normalCDF(Math.log(price / 100) / vol + vol / 2);
  }

  function mount(lab) {
    const svg = lab.querySelector('.dl-chart');
    const slider = lab.querySelector('input');
    const value = lab.querySelector('.dl-value');
    const series = [1, 15, 29].map((day, i) => {
      const item = lab.querySelector('.dl-legend').children[i];
      return {day, color: item.className, label: item.querySelector('b')};
    });
    const lo = +slider.min, hi = +slider.max;
    let left, right, top, bottom, guide;
    const x = price => left + (price - lo) / (hi - lo) * (right - left);
    const y = d => bottom - d * (bottom - top);
    function add(name, attrs, text) {
      const el = document.createElementNS('http://www.w3.org/2000/svg', name);
      for (const [key, v] of Object.entries(attrs)) el.setAttribute(key, v);
      if (text !== undefined) el.textContent = text;
      svg.appendChild(el);
      return el;
    }
    function update() {
      const price = +slider.value;
      value.textContent = price.toFixed(1);
      guide.setAttribute('x1', x(price));
      guide.setAttribute('x2', x(price));
      for (const s of series) {
        const d = delta(price, s.day);
        s.dot.setAttribute('cx', x(price));
        s.dot.setAttribute('cy', y(d));
        s.label.textContent = d.toFixed(4);
      }
    }
    function draw() {
      const w = svg.clientWidth, h = svg.clientHeight;
      if (!w || !h) return;
      left = 37; right = w - 16; top = 21; bottom = h - 27;
      svg.replaceChildren();
      add('text', {x: 0, y: 12, 'font-weight': 600}, 'Delta');
      for (let i = 0; i <= 4; i++) {
        const yy = y(i / 4);
        add('line', {x1:left, x2:right, y1:yy, y2:yy, class:'dl-grid'});
        add('text', {x:left-8, y:yy+4, 'text-anchor':'end'}, i / 4);
      }
      for (let p = lo; p <= hi; p += 5) {
        const xx = x(p);
        add('line', {x1:xx, x2:xx, y1:top, y2:bottom, class:'dl-grid'});
        add('text', {x:xx, y:bottom+20, 'text-anchor':'middle', 'font-weight':p===100 ? 700 : 500}, p);
      }
      for (const s of series) {
        const points = [];
        for (let i = 0; i <= 600; i++) {
          const p = lo + (hi - lo) * i / 600;
          points.push(x(p).toFixed(2) + ',' + y(delta(p, s.day)).toFixed(2));
        }
        add('polyline', {points:points.join(' '), class:'dl-path ' + s.color});
      }
      guide = add('line', {y1:top-6, y2:bottom+2, class:'dl-guide'});
      for (const s of series) s.dot = add('circle', {r:5, class:'dl-marker ' + s.color});
      update();
    }

    function scrub(event) {
      const offset = event.clientX - svg.getBoundingClientRect().left;
      slider.value = (lo + (hi - lo) * (offset - left) / (right - left)).toFixed(1);
      update();
    }
    svg.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !event.isPrimary) return;
      svg.setPointerCapture(event.pointerId);
      scrub(event);
    });
    svg.addEventListener('pointermove', event => {
      if (svg.hasPointerCapture(event.pointerId)) scrub(event);
    });
    slider.addEventListener('input', update);
    draw();
    new ResizeObserver(draw).observe(svg);
  }
  const init = () => document.querySelectorAll('.delta-lab').forEach(mount);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();
