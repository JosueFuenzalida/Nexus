// Núcleo de cálculo: funciones puras, sin DOM. Se prueba con: node --test
export const SQ3 = Math.sqrt(3);
const ok = x => x !== undefined && x !== null && x !== "" && !Number.isNaN(+x);

// Completa una carga con lo que falte: ingresado > típico > calculado. Registra el origen de cada dato.
export function resolver(c, tip, V) {
  const v = {}, o = {}, t = tip?.[c.tipo] || {};
  for (const k in c.in) if (ok(c.in[k])) { v[k] = +c.in[k]; o[k] = "ing"; }
  const set = (k, x, or) => { v[k] = x; o[k] = or; };
  const U = c.fases == 3 ? V.ll : V.ln, k3 = c.fases == 3 ? SQ3 : 1;
  if (!ok(v.cos) && ok(t.cos)) set("cos", t.cos, "tip");
  if (!ok(v.P)) {
    if (ok(v.HP)) { if (!ok(v.eta) && ok(t.eta)) set("eta", t.eta, "tip"); if (ok(v.eta)) set("P", v.HP * 0.746 / v.eta, "calc"); }
    else if (ok(v.I) && ok(v.cos)) set("P", k3 * U * v.I * v.cos / 1000, "calc");
    else if (ok(v.S) && ok(v.cos)) set("P", v.S * v.cos, "calc");
  }
  if (ok(v.P) && ok(v.cos)) {
    if (!ok(v.S)) set("S", v.P / v.cos, "calc");
    if (!ok(v.Q)) set("Q", v.P * Math.tan(Math.acos(v.cos)), "calc");
    if (!ok(v.I)) set("I", v.P * 1000 / (k3 * U * v.cos), "calc");
  }
  return { ...c, v, o };
}

export function fasesTotal(cs) {
  const T = { R: 0, S: 0, T: 0 };
  for (const c of cs) {
    const I = c.v?.I; if (!ok(I)) continue;
    if (c.fases == 3) for (const f in T) T[f] += I; else if (c.fase in T) T[c.fase] += I;
  }
  return T;
}
export function stats(T) {
  const a = [T.R, T.S, T.T], mx = Math.max(...a), mn = Math.min(...a), av = (a[0] + a[1] + a[2]) / 3;
  return { mx, mn, dif: mx - mn, des: av ? (mx - av) / av * 100 : 0 };
}
// Reparte las cargas monofásicas no fijadas: la mayor corriente primero, a la fase menos cargada.
export function balancear(cs) {
  const T = fasesTotal(cs.filter(c => c.fases == 3 || c.fijo));
  const asig = {};
  for (const c of cs.filter(c => c.fases == 1 && !c.fijo && ok(c.v?.I)).sort((a, b) => b.v.I - a.v.I)) {
    const f = Object.keys(T).sort((a, b) => T[a] - T[b])[0];
    asig[c.id] = f; T[f] += c.v.I;
  }
  return { asig, T };
}
export const totales = cs => {
  const P = cs.reduce((s, c) => s + (c.v?.P || 0), 0), Q = cs.reduce((s, c) => s + (c.v?.Q || 0), 0), S = Math.hypot(P, Q);
  return { P, Q, S, fp: S ? P / S : null };
};
