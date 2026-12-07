import { resolver, fasesTotal, balancear, stats, totales } from "./core/calc.js";
import { nuevoProyecto, nuevaCarga, validar } from "./core/schema.js";
import { informe } from "./core/report.js";
const $ = id => document.getElementById(id), fmt = (x, d = 2) => x == null ? "" : (+x).toFixed(d);
let tip = {}, P = nuevoProyecto();
try { P = JSON.parse(localStorage.getItem("proy")) || P; } catch {}
const est = () => P.estados.propuesto.cargas;
const solve = () => est().map(c => resolver(c, tip, P.meta.V));
const save = () => { try { localStorage.setItem("proy", JSON.stringify(P)); } catch {} };

function render() {
  const m = P.meta, tri = m.sistema === "3F";
  $("cfg").innerHTML = `<label>Proyecto<input class="w" id="pn" value="${m.nombre}"></label>
   <label>Modo<select id="mo"><option value="nueva"${m.modo=="nueva"?" selected":""}>Instalación nueva</option><option value="intervencion"${m.modo!="nueva"?" selected":""}>Intervención</option></select></label>
   <label>Sistema<select id="si"><option value="3F"${tri?" selected":""}>Trifásico</option><option value="1F"${tri?"":" selected"}>Monofásico</option></select></label>
   <label>V entre fases<input id="vl" type="number" value="${m.V.ll}"></label><label>V fase-neutro<input id="vn" type="number" value="${m.V.ln}"></label>`;
  const rs = solve(), tipos = `<option value="">(sin tipo)</option>` + Object.entries(tip).filter(([k]) => k[0] != "_").map(([k, t]) => `<option value="${k}">${t.nombre}</option>`).join("");
  const cell = (c, r, k, st = "any") => `<td><input type="number" step="${st}" data-id="${c.id}" data-k="${k}" value="${c.in[k] ?? ""}" placeholder="${fmt(r.v[k], 3)}" class="${r.o[k] == "tip" ? "tip" : r.o[k] == "calc" ? "calc" : ""}"></td>`;
  const out = (r, k, d = 2) => `<td class="n ${r.o[k] == "tip" ? "tip" : r.o[k] == "calc" ? "calc" : ""}">${fmt(r.v[k], d)}</td>`;
  $("tb").innerHTML = `<thead><tr><th>Carga</th><th>Tipo</th><th>Fases</th><th>Fase</th><th>Fija</th><th>Potencia (kW)</th><th>Potencia (HP)</th><th>η</th><th>cos φ</th><th>I (A)</th><th>P (kW)</th><th>Q (kvar)</th><th>S (kVA)</th><th></th></tr></thead><tbody>` +
   rs.map(r => { const c = est().find(x => x.id == r.id); return `<tr><td><input class="w" data-id="${c.id}" data-f="nombre" value="${c.nombre}"></td>
    <td><select data-id="${c.id}" data-f="tipo">${tipos.replace(`value="${c.tipo}"`, `value="${c.tipo}" selected`)}</select></td>
    <td><select data-id="${c.id}" data-f="fases"><option${c.fases==1?" selected":""}>1</option>${tri?`<option${c.fases==3?" selected":""}>3</option>`:""}</select></td>
    <td><select data-id="${c.id}" data-f="fase"${c.fases==3||!tri?" disabled":""}>${["R","S","T"].map(x=>`<option${c.fase==x?" selected":""}>${x}</option>`).join("")}</select></td>
    <td><input type="checkbox" data-id="${c.id}" data-f="fijo"${c.fijo?" checked":""}${c.fases==3||!tri?" disabled":""}></td>
    ${cell(c,r,"P")}${cell(c,r,"HP")}${cell(c,r,"eta","0.01")}${cell(c,r,"cos","0.01")}${cell(c,r,"I")}${out(r,"P")}${out(r,"Q")}${out(r,"S")}
    <td><button class="s" data-del="${c.id}" aria-label="Eliminar">×</button></td></tr>`; }).join("") + `</tbody>`;
  const T = fasesTotal(rs), s = stats(T), t = totales(rs);
  $("res").innerHTML = (tri ? `<div><b>${fmt(T.R,1)} / ${fmt(T.S,1)} / ${fmt(T.T,1)} A</b><span>Corriente en R / S / T</span></div><div><b>${fmt(s.dif,1)} A · ${fmt(s.des,1)} %</b><span>Imax − Imin · desequilibrio</span></div>` : `<div><b>${fmt(T.R,1)} A</b><span>Corriente total</span></div>`) +
   `<div><b>${fmt(t.P)} kW · ${fmt(t.Q)} kvar</b><span>P · Q totales</span></div><div><b>${fmt(t.S)} kVA</b><span>S total</span></div><div><b>${fmt(t.fp,3)}</b><span>FP global</span></div>`;
  $("bal").style.display = tri ? "" : "none"; save();
}
document.addEventListener("change", e => {
  const t = e.target, id = t.dataset.id, cs = est();
  if (t.id == "pn") P.meta.nombre = t.value; else if (t.id == "mo") P.meta.modo = t.value;
  else if (t.id == "si") { P.meta.sistema = t.value; if (t.value == "1F") cs.forEach(c => { c.fases = 1; c.fase = "R"; }); }
  else if (t.id == "vl") P.meta.V.ll = +t.value; else if (t.id == "vn") P.meta.V.ln = +t.value;
  else if (id) { const c = cs.find(x => x.id == id);
    if (t.dataset.k) { if (t.value === "") delete c.in[t.dataset.k]; else c.in[t.dataset.k] = +t.value; }
    else if (t.dataset.f) c[t.dataset.f] = t.type == "checkbox" ? t.checked : t.dataset.f == "fases" ? +t.value : t.value; }
  else return; render();
});
document.addEventListener("click", e => { const d = e.target.dataset.del; if (d) { P.estados.propuesto.cargas = est().filter(c => c.id != d); render(); } });
$("add").onclick = () => { est().push(nuevaCarga()); render(); };
$("bal").onclick = () => { const rs = solve(), { asig } = balancear(rs); est().forEach(c => { if (asig[c.id]) c.fase = asig[c.id]; }); render(); };
const dl = (txt, name, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt], { type })); a.download = name; a.click(); URL.revokeObjectURL(a.href); };
const slug = () => P.meta.nombre.replace(/[^\w]+/g, "_");
$("sv").onclick = () => dl(JSON.stringify(P, null, 2), slug() + ".json", "application/json");
$("md").onclick = () => { const rs = solve(), T = fasesTotal(rs); dl(informe(P, rs, T, stats(T), totales(rs)), slug() + "_informe.md", "text/markdown"); };
$("ld").onchange = async e => { try { const p = JSON.parse(await e.target.files[0].text()), er = validar(p); if (er.length) return alert(er.join("\n")); P = p; render(); } catch { alert("Archivo no válido."); } };
fetch("data/tipicos.json").then(r => r.json()).then(j => tip = j).catch(() => {}).finally(render);
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
