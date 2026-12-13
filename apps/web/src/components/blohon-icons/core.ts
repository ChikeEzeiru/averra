// @ts-nocheck
// Generated from Blohon Icons. Draws an icon's shapes as SVG markup for the chosen style and weight.
  // ---------- Geometry helpers ----------
  const f = n => (Math.round(n * 100) / 100).toString();
  const P = (x, y) => [x, y];

  // Drawings are made on a 17px live area, then scaled so icons fill more of the 24px grid.
  const K = 1.12;
  const T = p => { const q = [12 + (p[0] - 12) * K, 12 + (p[1] - 12) * K]; if (p[2]) q.push(1); return q; };

  function polarPts(cx, cy, list) {
    return list.map(([deg, r]) => {
      const a = deg * Math.PI / 180;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    });
  }

  // Points along an ellipse arc. Angles in degrees, 0 = right, 90 = down.
  // Inner points are marked as curve points; the two ends stay real corners.
  function arcPts(cx, cy, rx, ry, a0, a1, steps) {
    const out = [];
    for (let i = 0; i <= steps; i++) {
      const a = (a0 + (a1 - a0) * i / steps) * Math.PI / 180;
      const p = [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
      if (i > 0 && i < steps) p.push(1);
      out.push(p);
    }
    return out;
  }

  // One full S-shaped wave from x0 to x1 around height y, for flowing edges like a flag's.
  function wavePts(x0, x1, y, amp, steps) {
    const out = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = [x0 + (x1 - x0) * t, y - amp * Math.sin(2 * Math.PI * t)];
      if (i > 0 && i < steps) p.push(1);
      out.push(p);
    }
    return out;
  }

  // Turns points around the grid's centre, for icons drawn upright then tilted (paperclip, rocket)
  function rot(pts, deg) {
    const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return pts.map(p => {
      const q = [12 + (p[0] - 12) * c - (p[1] - 12) * s, 12 + (p[0] - 12) * s + (p[1] - 12) * c];
      if (p[2]) q.push(1);
      return q;
    });
  }

  // Rounds every corner of a polyline. r is the corner radius, s the smoothing (0 to 1).
  // Smoothing starts each curve earlier and eases into it, the way a squircle does.
  // Points with a third value of 1 sit on a curve and are always blended smoothly.
  function roundedPath(pts, closed, r, s) {
    s = s || 0;
    const n = pts.length;
    const hasCurve = pts.some(p => p[2]);
    if ((r <= 0.001 && !hasCurve) || n < 3) {
      return 'M' + pts.map(p => f(p[0]) + ' ' + f(p[1])).join(' L') + (closed ? ' Z' : '');
    }
    const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
    const isCorner = i => closed || (i > 0 && i < n - 1);
    const corners = [];
    for (let i = 0; i < n; i++) {
      if (!isCorner(i)) { corners.push(null); continue; }
      const C = pts[i], A = pts[(i - 1 + n) % n], B = pts[(i + 1) % n];
      const rLocal = C[2] ? 50 : r;
      const sLocal = C[2] ? 0 : s;
      if (rLocal <= 0.001) { corners.push(null); continue; }
      const la = len(C, A), lb = len(C, B);
      if (la < 0.01 || lb < 0.01) { corners.push(null); continue; }
      const ua = [(A[0] - C[0]) / la, (A[1] - C[1]) / la];
      const ub = [(B[0] - C[0]) / lb, (B[1] - C[1]) / lb];
      const cos = Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1]));
      const theta = Math.acos(cos);
      if (theta > Math.PI - 0.003 || theta < 0.02) { corners.push(null); continue; }
      const tanHalf = Math.tan(theta / 2);
      const availA = isCorner((i - 1 + n) % n) ? la / 2 : la;
      const availB = isCorner((i + 1) % n) ? lb / 2 : lb;
      let dCirc = rLocal / tanHalf;
      let dOut = dCirc * (1 + sLocal);
      const limit = Math.min(availA, availB);
      if (dOut > limit) { dOut = limit; dCirc = limit / (1 + sLocal); }
      const rr = dCirc * tanHalf;
      const k = (4 / 3) * Math.tan((Math.PI - theta) / 4) * rr;
      const ctrl = Math.max(0, dCirc - k) * (1 - 0.65 * sLocal);
      corners.push({
        T1: [C[0] + ua[0] * dOut, C[1] + ua[1] * dOut],
        C1: [C[0] + ua[0] * ctrl, C[1] + ua[1] * ctrl],
        C2: [C[0] + ub[0] * ctrl, C[1] + ub[1] * ctrl],
        T2: [C[0] + ub[0] * dOut, C[1] + ub[1] * dOut]
      });
    }
    const pt = p => f(p[0]) + ' ' + f(p[1]);
    const seg = c => ' L' + pt(c.T1) + ' C' + pt(c.C1) + ' ' + pt(c.C2) + ' ' + pt(c.T2);
    let d = '';
    if (closed) {
      const c0 = corners[0];
      d = c0 ? 'M' + pt(c0.T2) : 'M' + pt(pts[0]);
      for (let k = 1; k <= n; k++) {
        const i = k % n, c = corners[i];
        if (c) d += seg(c);
        else if (k < n) d += ' L' + pt(pts[i]);
      }
      d += ' Z';
    } else {
      d = 'M' + pt(pts[0]);
      for (let i = 1; i < n; i++) {
        const c = corners[i];
        d += c ? seg(c) : ' L' + pt(pts[i]);
      }
    }
    return d;
  }

  // Opens a closed outline with a gap on one of its sides.
  // gap.seg: side from point seg to point seg+1. gap.t: where along it (0 to 1). gap.len: gap length.
  // The gap is measured along the outline, so it can span several sides or curve steps.
  function breakLoop(pts, g) {
    const n = pts.length, P2 = pts.concat(pts);
    const cum = [0];
    for (let i = 0; i < 2 * n; i++) {
      const A = P2[i], B = P2[i + 1] || P2[0];
      cum.push(cum[i] + Math.hypot(B[0] - A[0], B[1] - A[1]));
    }
    const total = cum[n];
    const k = g.seg % n;
    const center = cum[k] + g.t * (cum[k + 1] - cum[k]);
    const sPos = (center + g.len / 2) % total;
    const ePos = sPos + total - g.len;
    const pointAt = pos => {
      let i = 0;
      while (cum[i + 1] < pos) i++;
      const L = cum[i + 1] - cum[i], t = L ? (pos - cum[i]) / L : 0;
      const A = P2[i], B = P2[i + 1] || P2[0];
      return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
    };
    const out = [pointAt(sPos)];
    for (let j = 1; j < 2 * n; j++) if (cum[j] > sPos + 1e-6 && cum[j] < ePos - 1e-6) out.push(P2[j]);
    out.push(pointAt(ePos));
    return out;
  }

  // Opens an outline right at a corner, the way the image icon does.
  // One side runs straight past the corner to the outline's outer edge; the other side stops short.
  // extend 'in': the side arriving at the corner runs through. extend 'out': the side leaving it does.
  // This is the default break. With no corner given, it picks the bottom-left corner and lets the
  // flatter side run through, so a plain `gap: {}` matches the image icon.
  function cornerBreak(pts, g, half) {
    const n = pts.length, len = g.len || 3.4;
    let c = g.corner;
    if (c === undefined) {
      c = 0;
      pts.forEach((p, i) => { if (p[0] - p[1] < pts[c][0] - pts[c][1]) c = i; });
    }
    const at = i => pts[((i % n) + n) % n];
    const C = at(c), prev = at(c - 1), next = at(c + 1);
    const unit = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
    const flat = (a, b) => Math.abs(b[0] - a[0]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1);
    const extend = g.extend || (flat(prev, C) >= flat(C, next) ? 'in' : 'out');
    const out = [];
    if (extend === 'out') {
      const u = unit(next, C);
      out.push([C[0] + u[0] * half, C[1] + u[1] * half]);
      for (let k = 1; k < n; k++) out.push(at(c + k));
      const v = unit(prev, C);
      out.push([C[0] - v[0] * len, C[1] - v[1] * len]);
    } else {
      const u = unit(C, next);
      out.push([C[0] + u[0] * len, C[1] + u[1] * len]);
      for (let k = 1; k < n; k++) out.push(at(c + k));
      const v = unit(prev, C);
      out.push([C[0] + v[0] * half, C[1] + v[1] * half]);
    }
    return out;
  }

  const rectPts = (x, y, w, h) => [P(x, y), P(x + w, y), P(x + w, y + h), P(x, y + h)];


  // ---------- Renderer ----------
  // Badges: a small mark at the bottom right of any icon. The icon is cut away around it.
  // Outline and Duotone draw the mark as lines; Fill puts it on a solid disc with the mark cut out.
  const BADGES = {
    plus: { lines: [[[0, -2.3], [0, 2.3]], [[-2.3, 0], [2.3, 0]]] },
    minus: { lines: [[[-2.3, 0], [2.3, 0]]] },
    check: { lines: [[[-2.4, 0.1], [-0.7, 1.8], [2.5, -1.4]]] },
    x: { lines: [[[-1.8, -1.8], [1.8, 1.8]], [[1.8, -1.8], [-1.8, 1.8]]] },
    clock: { ring: 3, lines: [[[0, -1.6], [0, 0], [1.4, 0]]] },
    alert: { lines: [[[0, -2.4], [0, 0.4]]], dot: [0, 2] }
  };
  function withBadge(body, name, s, color, idb) {
    const B = BADGES[name], cx = 17.6, cy = 17.6, C = T([cx, cy]);
    // Lines are drawn a little larger in Outline, where there is no disc to fill
    let g = 1;
    const path = l => 'M' + l.map(p => { const q = T([cx + p[0] * g, cy + p[1] * g]); return f(q[0]) + ' ' + f(q[1]); }).join(' L');
    const clear = 3.3 + 1.3 * s.stroke;
    const box = 'maskUnits="userSpaceOnUse" x="-2" y="-2" width="28" height="28"><rect x="-2" y="-2" width="28" height="28" fill="#fff"/>';
    const lines = (stroke, w) => B.lines.map(l => `<path d="${path(l)}" fill="none" stroke="${stroke}" stroke-width="${f(w)}" stroke-linecap="butt" stroke-linejoin="round"/>`).join('')
      + (B.dot ? (() => { const q = T([cx + B.dot[0] * g, cy + B.dot[1] * g]); return `<circle cx="${f(q[0])}" cy="${f(q[1])}" r="${f(w * 0.7)}" fill="${stroke}"/>`; })() : '');
    const out = `<mask id="${idb}-m" ${box}<circle cx="${f(C[0])}" cy="${f(C[1])}" r="${f(clear)}" fill="#000"/></mask><g mask="url(#${idb}-m)">${body}</g>`;
    if (s.style === 'fill') {
      const disc = clear - 0.8 * s.stroke;
      return out + `<mask id="${idb}-g" ${box}${lines('#000', s.stroke * 0.85)}</mask>` +
        `<circle cx="${f(C[0])}" cy="${f(C[1])}" r="${f(disc)}" fill="${color}" mask="url(#${idb}-g)"/>`;
    }
    g = 1.15;
    return out + lines(color, s.stroke) + (B.ring ? `<circle cx="${f(C[0])}" cy="${f(C[1])}" r="${f(B.ring * K * g)}" fill="none" stroke="${color}" stroke-width="${f(s.stroke)}"/>` : '');
  }

  // Returns the drawable form of a shape. Outlines use the open version when Open outlines is on.
  function geom(sh, s, forStroke) {
    const open = forStroke && s.open && sh.gap;
    if (sh.t === 'circle') {
      if (open) {
        const a0 = sh.gap.at + sh.gap.len / 2, a1 = sh.gap.at + 360 - sh.gap.len / 2;
        return { d: roundedPath(arcPts(sh.cx, sh.cy, sh.r, sh.r, a0, a1, 48).map(T), false, 0, 0) };
      }
      return { c: [12 + (sh.cx - 12) * K, 12 + (sh.cy - 12) * K, sh.r * K] };
    }
    let pts = sh.pts, closed = sh.closed;
    if (sh.ext) {
      const [A, B] = pts, L = Math.hypot(A[0] - B[0], A[1] - B[1]), h = s.stroke / 2 / K;
      pts = [[A[0] + (A[0] - B[0]) / L * h, A[1] + (A[1] - B[1]) / L * h]].concat(pts.slice(1));
    }
    if (sh.extEnd) {
      const A = pts[pts.length - 1], B = pts[pts.length - 2], L = Math.hypot(A[0] - B[0], A[1] - B[1]), h = s.stroke / 2 / K;
      pts = pts.slice(0, -1).concat([[A[0] + (A[0] - B[0]) / L * h, A[1] + (A[1] - B[1]) / L * h]]);
    }
    if (open && closed) {
      pts = sh.gap.seg === undefined ? cornerBreak(pts, sh.gap, s.stroke / 2 / K) : breakLoop(pts, sh.gap);
      closed = false;
    }
    return { d: roundedPath(pts.map(T), closed, s.radius * (sh.rm || 1), s.smooth) };
  }

  function renderIcon(def, s, opt = {}) {
    let lid = 0;
    const size = opt.size || s.size;
    const color = opt.color || (s.color === 'theme' ? 'currentColor' : s.color);
    const sw = f(s.stroke);
    const lineRule = `stroke-width="${sw}" stroke-linecap="butt" stroke-linejoin="round"`;
    const strokeAttrs = `stroke="${color}" ${lineRule}`;

    const el = (sh, attrs, forStroke, dotFill) => {
      if (sh.t === 'dot') {
        return `<circle cx="${f(12 + (sh.cx - 12) * K)}" cy="${f(12 + (sh.cy - 12) * K)}" r="${f(s.stroke * (sh.size || 0.7))}" fill="${dotFill || color}" stroke="none"/>`;
      }
      if (sh.cap) attrs = attrs.replace('stroke-linecap="butt"', `stroke-linecap="${sh.cap}"`);
      // solid shapes are filled in every style, like the clipboard's clip
      if (sh.solid) attrs = attrs.replace('fill="none"', `fill="${color}"`);
      const g = geom(sh, s, forStroke);
      if (g.c) return `<circle cx="${f(g.c[0])}" cy="${f(g.c[1])}" r="${f(g.c[2])}" ${attrs}/>`;
      return `<path d="${g.d}" ${attrs}/>`;
    };

    // strokeOnly shapes draw only as outlines; fillOnly shapes only in Fill and the Duotone tint.
    // when: 'open' or 'closed' picks a drawing for one Open outlines setting.
    const showsAsLine = x => !x.fillOnly && (!x.when || (x.when === 'open') === !!s.open);
    const lines = def.filter(showsAsLine);
    const fills = def.filter(x => x.fill);
    const details = def.filter(x => x.detail && !x.strokeOnly);
    let body = '';

    if (s.style === 'outline') {
      body = lines.map(sh => el(sh, `fill="none" ${strokeAttrs}`, true)).join('');
    } else if (s.style === 'duotone') {
      // Duotone follows the outline drawing: Fill-only badge discs (layer 2) get no tint
      body = fills.filter(sh => (sh.layer || 1) === 1).map(sh => el(sh, `fill="${s.tone}" fill-opacity="${f(s.toneOpacity)}" stroke="none"`, false)).join('')
           + lines.map(sh => el(sh, `fill="none" ${strokeAttrs}`, true)).join('');
    } else {
      const others = def.filter(x => !x.fill && !x.detail && !x.strokeOnly);
      // Each layer gets its own cut-outs, so a badge on layer 2 can sit in a bite cut from layer 1
      // and still have its own glyph cut out of it. cutFill cuts a solid shape plus a border.
      const layers = [...new Set(fills.map(x => x.layer || 1))].sort();
      body = layers.map(L => {
        const lf = fills.filter(x => (x.layer || 1) === L), ld = details.filter(x => (x.layer || 1) === L);
        const filled = lf.map(sh => el(sh, `fill="${color}" ${strokeAttrs}`, false)).join('');
        if (!ld.length) return filled;
        const id = (opt.idBase || 'ic') + '-' + (lid++);
        const cuts = ld.map(sh => el(sh, `fill="${sh.cutFill ? '#000' : 'none'}" stroke="#000" stroke-width="${f(s.stroke * (sh.cutScale || 1))}" stroke-linecap="butt" stroke-linejoin="round"`, !sh.cutFill, '#000')).join('');
        return `<mask id="${id}" maskUnits="userSpaceOnUse" x="-2" y="-2" width="28" height="28"><rect x="-2" y="-2" width="28" height="28" fill="#fff"/>${cuts}</mask><g mask="url(#${id})">${filled}</g>`;
      }).join('')
        + others.map(sh => el(sh, `fill="none" ${strokeAttrs}`, true)).join('')
        + (fills.length ? '' : details.map(sh => el(sh, `fill="none" ${strokeAttrs}`, true)).join(''));
    }
    const badge = opt.badge || s.badge;
    if (badge && BADGES[badge]) {
      const idb = opt.idBase ? opt.idBase + '-bd' : 'bd' + Math.random().toString(36).slice(2, 8);
      body = withBadge(body, badge, s, color, idb);
    }
    return body;
  }

  // ---------- State ----------

export { renderIcon };
