import test from "node:test"; import assert from "node:assert/strict";
import { resolver, balancear, fasesTotal } from "../js/core/calc.js";
const V = { ll: 380, ln: 220 }, tip = { m: { eta: 0.9, cos: 0.86 } };
const near = (a, b, e = 0.01) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);
test("motor 3F 25 HP con típicos", () => { const c = resolver({ fases: 3, tipo: "m", in: { HP: 25 } }, tip, V);
  near(c.v.P, 20.722); near(c.v.I, 36.61); assert.equal(c.o.eta, "tip"); assert.equal(c.o.P, "calc"); });
test("dato ingresado manda sobre el típico", () => { const c = resolver({ fases: 3, tipo: "m", in: { HP: 25, eta: 0.95 } }, tip, V);
  assert.equal(c.o.eta, "ing"); near(c.v.P, 19.632); });
test("cálculo inverso: I y cos φ dan P (1F)", () => { const c = resolver({ fases: 1, in: { I: 10, cos: 0.9 } }, {}, V);
  near(c.v.P, 1.98); assert.equal(c.o.P, "calc"); });
test("equilibrio: tres cargas iguales a fases distintas", () => {
  const cs = [1, 2, 3].map(i => resolver({ id: "c" + i, fases: 1, fase: "R", in: { P: 2, cos: 1 } }, {}, V));
  const { asig, T } = balancear(cs); assert.equal(new Set(Object.values(asig)).size, 3); near(T.R, T.S, 1e-9); near(T.S, T.T, 1e-9); });
test("carga trifásica suma en las tres fases", () => { const T = fasesTotal([resolver({ id: "a", fases: 3, in: { P: 10, cos: 1 } }, {}, V)]); near(T.R, T.T, 1e-9); });
