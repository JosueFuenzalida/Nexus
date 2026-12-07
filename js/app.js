import { resolver, fasesTotal, balancear, stats, totales } from "./core/calc.js";
import { nuevoProyecto, nuevaCarga, validar } from "./core/schema.js";
import { informe } from "./core/report.js";
import { DEF, DESC, compilar } from "./core/formulas.js";
import { crearNube } from "./core/nube.js";
const $ = id => document.getElementById(id), fmt = (x, d = 2) => x == null || Number.isNaN(x) ? "" : (+x).toFixed(d);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const LS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, SS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
let P = LS("proy", nuevoProyecto()), AJ = null, BASE = {};
const est = () => P.estados.propuesto.cargas, tri = () => P.meta.sistema === "3F";
const solve = () => est().map(c => resolver(c, AJ.tipos, P.meta.V, AJ));
const cls = (r, k) => r.o[k] == "tip" ? "tip" : r.o[k] == "calc" ? "calc" : "";
const pct = x => x == null ? "" : +(x * 100).toFixed(2);

function render() {
  const m = P.meta, t3 = tri();
  $("cfg").innerHTML = `<label>Proyecto<input class="w" id="pn" value="${esc(m.nombre)}"></label>
   <label>Modo<select id="mo"><option value="nueva"${m.modo == "nueva" ? " selected" : ""}>Instalación nueva</option><option value="intervencion"${m.modo != "nueva" ? " selected" : ""}>Intervención</option></select></label>
   <label>Sistema<select id="si"><option value="3F"${t3 ? " selected" : ""}>Trifásico</option><option value="1F"${t3 ? "" : " selected"}>Monofásico</option></select></label>
   <label>V entre fases<input id="vl" type="number" value="${m.V.ll}"></label><label>V fase-neutro<input id="vn" type="number" value="${m.V.ln}"></label>`;
  const rs = solve(), opt = `<option value="">(sin tipo)</option>` + Object.entries(AJ.tipos).map(([k, t]) => `<option value="${esc(k)}">${esc(t.nombre)}</option>`).join("");
  const cell = (c, r, k, st = "any") => `<td><input type="number" step="${st}" data-id="${c.id}" data-k="${k}" value="${k == "eta" ? pct(c.in.eta) : c.in[k] ?? ""}" placeholder="${k == "eta" ? pct(r.v.eta) : fmt(r.v[k], 3)}" class="${cls(r, k)}"></td>`;
  const out = (r, k) => `<td class="n ${cls(r, k)}">${fmt(r.v[k])}</td>`;
  $("tb").innerHTML = `<thead><tr><th>Carga</th><th>Tipo</th><th>Fases</th><th>Fase</th><th title="Si está marcada, el botón de equilibrio no cambia la fase de esta carga">Fija ⓘ</th><th>P (kW)</th><th>HP</th><th>η (%)</th><th>cos φ</th><th>I (A)</th><th>P calc.</th><th>Q (kvar)</th><th>S (kVA)</th><th></th></tr></thead><tbody>` +
   rs.map(r => { const c = est().find(x => x.id == r.id); return `<tr><td><input class="w" data-id="${c.id}" data-f="nombre" value="${esc(c.nombre)}">${r.err.length ? `<div class="err">${esc(r.err[0])}</div>` : ""}</td>
    <td><select data-id="${c.id}" data-f="tipo">${opt.replace(`value="${esc(c.tipo)}"`, `value="${esc(c.tipo)}" selected`)}</select></td>
    <td><select data-id="${c.id}" data-f="fases"><option${c.fases == 1 ? " selected" : ""}>1</option>${t3 ? `<option${c.fases == 3 ? " selected" : ""}>3</option>` : ""}</select></td>
    <td><select data-id="${c.id}" data-f="fase"${c.fases == 3 || !t3 ? " disabled" : ""}>${["R", "S", "T"].map(x => `<option${c.fase == x ? " selected" : ""}>${x}</option>`).join("")}</select></td>
    <td><input type="checkbox" data-id="${c.id}" data-f="fijo"${c.fijo ? " checked" : ""}${c.fases == 3 || !t3 ? " disabled" : ""}></td>
    ${cell(c, r, "P")}${cell(c, r, "HP")}${cell(c, r, "eta", "0.1")}${cell(c, r, "cos", "0.01")}${cell(c, r, "I")}${out(r, "P")}${out(r, "Q")}${out(r, "S")}<td><button class="s" data-del="${c.id}" aria-label="Eliminar">×</button></td></tr>`; }).join("") + `</tbody>`;
  const T = fasesTotal(rs), s = stats(T), t = totales(rs), bajo = t.fp != null && t.fp < AJ.constantes.fp_min;
  $("res").innerHTML = (t3 ? `<div><b>${fmt(T.R, 1)} / ${fmt(T.S, 1)} / ${fmt(T.T, 1)} A</b><span>Corriente en R / S / T</span></div><div><b>${fmt(s.dif, 1)} A · ${fmt(s.des, 1)} %</b><span>Imax − Imin · desequilibrio</span></div>` : `<div><b>${fmt(T.R, 1)} A</b><span>Corriente total</span></div>`) +
   `<div><b>${fmt(t.P)} kW · ${fmt(t.Q)} kvar</b><span>P · Q totales</span></div><div><b>${fmt(t.S)} kVA</b><span>S total</span></div><div><b>${fmt(t.fp, 3)}${bajo ? " ⚠" : ""}</b><span>FP global${bajo ? " (bajo el mínimo " + AJ.constantes.fp_min + ")" : ""}</span></div>`;
  $("bal").style.display = t3 ? "" : "none"; SS("proy", P);
}
document.addEventListener("change", e => {
  const t = e.target, id = t.dataset.id, cs = est();
  if (t.id == "pn") P.meta.nombre = t.value; else if (t.id == "mo") P.meta.modo = t.value;
  else if (t.id == "si") { P.meta.sistema = t.value; if (t.value == "1F") cs.forEach(c => { c.fases = 1; c.fase = "R"; }); }
  else if (t.id == "vl") P.meta.V.ll = +t.value; else if (t.id == "vn") P.meta.V.ln = +t.value;
  else if (id) { const c = cs.find(x => x.id == id);
    if (t.dataset.k) { const k = t.dataset.k; if (t.value === "") delete c.in[k]; else c.in[k] = k == "eta" ? (+t.value > 1 ? +t.value / 100 : +t.value) : +t.value; } // 89,5 y 0,895 valen igual
    else if (t.dataset.f) c[t.dataset.f] = t.type == "checkbox" ? t.checked : t.dataset.f == "fases" ? +t.value : t.value; }
  else return; render();
});
document.addEventListener("click", e => { const d = e.target.dataset.del; if (d) { P.estados.propuesto.cargas = est().filter(c => c.id != d); render(); } });
$("add").onclick = () => { est().push(nuevaCarga()); render(); };
$("bal").onclick = () => {
  const rs = solve(), libres = rs.filter(c => c.fases == 1 && !c.fijo && c.v.I != null);
  if (!libres.length) { $("bm").textContent = "No hay cargas monofásicas no fijas con corriente calculada. Ingresa potencia (kW o HP) y cos φ, o la corriente."; return; }
  const a = stats(fasesTotal(rs)), { asig } = balancear(rs); est().forEach(c => { if (asig[c.id]) c.fase = asig[c.id]; }); render();
  $("bm").textContent = `Equilibrio aplicado a ${libres.length} carga(s) monofásica(s). Imax − Imin: ${fmt(a.dif, 1)} A → ${fmt(stats(fasesTotal(solve())).dif, 1)} A.`;
};
const dl = (txt, name, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt], { type })); a.download = name; a.click(); URL.revokeObjectURL(a.href); };
const slug = () => P.meta.nombre.replace(/[^\w]+/g, "_");
$("sv").onclick = () => dl(JSON.stringify(P, null, 2), slug() + ".json", "application/json");
$("md").onclick = () => { const rs = solve(), T = fasesTotal(rs); dl(informe(P, rs, T, stats(T), totales(rs)), slug() + "_informe.md", "text/markdown"); };
$("ld").onchange = async e => { try { const p = JSON.parse(await e.target.files[0].text()), er = validar(p); if (er.length) return alert(er.join("\n")); P = p; render(); } catch { alert("Archivo no válido."); } };

// ===== Ajustes y nube =====
const saveAJ = () => SS("ajustes", AJ);
function renAj() {
  const ne = AJ.nube = LS("nube", {}), c = AJ.constantes;
  $("v1").innerHTML = `<h2>Constantes</h2><div class="bar">${Object.entries(c).map(([k, v]) => `<label>${esc(k)}<input type="number" step="any" data-c="${esc(k)}" value="${v}"></label>`).join("")}</div>
  <p class="note">kHP: kW por HP. fp_min: FP mínimo normativo (avisa en los totales). fp_obj: FP objetivo (se usará en el banco de condensadores).</p>
  <h2>Fórmulas</h2><div class="w"><table><tbody>${Object.entries(AJ.formulas).map(([k, f]) => `<tr><td>${esc(DESC[k] || k)}<br><span class="err" id="fe_${k}"></span></td><td><input class="f" data-fm="${k}" value="${esc(f)}"></td></tr>`).join("")}</tbody></table></div>
  <p class="note">Variables: P (kW), Q (kvar), S (kVA), I (A), cos (cos φ), eta (fracción), HP, U (tensión entre fases si la carga es trifásica; fase-neutro si es monofásica) y las constantes de arriba. Funciones: sqrt, tan, acos, atan, abs, min, max, pow, log; pi y raiz3. Potencia con ^.</p>
  <h2>Tipos de carga</h2><div class="w"><table><thead><tr><th>Nombre</th><th>η (%)</th><th>cos φ</th><th>Fuente</th><th></th></tr></thead><tbody>${Object.entries(AJ.tipos).map(([k, t]) => `<tr><td><input class="w" data-tp="${esc(k)}" data-q="nombre" value="${esc(t.nombre)}"></td><td><input class="t" type="number" step="any" data-tp="${esc(k)}" data-q="eta" value="${pct(t.eta)}"></td><td><input class="t" type="number" step="0.01" data-tp="${esc(k)}" data-q="cos" value="${t.cos ?? ""}"></td><td><input class="w" data-tp="${esc(k)}" data-q="fuente" value="${esc(t.fuente)}"></td><td><button class="s" data-dt="${esc(k)}">×</button></td></tr>`).join("")}</tbody></table></div>
  <div class="bar"><button id="at">Agregar tipo</button><button class="s" id="ae">Exportar ajustes</button><label>Importar ajustes<input type="file" id="ai" accept=".json" class="w"></label><button class="s" id="ar">Restaurar valores de fábrica</button></div>
  <p class="note">El tipo solo sirve para autocompletar η y cos φ cuando no los ingresas. Un dato ingresado siempre manda sobre el del tipo.</p>
  <h2>Nube (GitHub)</h2><div class="bar"><label>Repositorio (usuario/repo)<input class="w" id="nr" value="${esc(ne.repo)}"></label><label>Rama<input id="nb" value="${esc(ne.rama || "main")}"></label><label>Carpeta<input id="nc" value="${esc(ne.carpeta || "electrica")}"></label><label>Token<input class="w" id="nt" type="password" autocomplete="off" value="${esc(ne.token)}"></label></div>
  <div class="bar"><button id="gp">Guardar proyecto</button><button class="s" id="gl">Ver proyectos</button><select id="gs" class="w"></select><button class="s" id="go">Abrir seleccionado</button><button class="s" id="ga">Guardar ajustes</button><button class="s" id="gc">Cargar ajustes</button></div>
  <p class="note" id="nm"></p><p class="note">Usa un repositorio <b>privado</b> y un token fine-grained limitado a ese repositorio con permiso de contenidos (lectura y escritura). El token queda solo en este navegador: no se incluye en proyectos, ajustes ni informes. Si dos dispositivos editan el mismo archivo, la app avisa del conflicto en vez de pisarlo.</p>`;
}
const nube = async fn => { try { const n = (id => $(id).value); const cfg = { repo: n("nr").trim(), rama: n("nb").trim() || "main", carpeta: n("nc").trim(), token: n("nt").trim() }; SS("nube", cfg); $("nm").textContent = "Trabajando…"; $("nm").textContent = (await fn(crearNube(cfg))) || "Listo."; } catch (e) { $("nm").textContent = "Error: " + e.message; } };
const guardar = async (n, nombre, txt) => { try { return await n.escribir(nombre, txt, { msg: "Actualiza " + nombre }) && "Guardado en la nube."; } catch (e) { if (e.message == "existe" && confirm("Ya existe en la nube. ¿Sobrescribir?")) { await n.escribir(nombre, txt, { forzar: true }); return "Sobrescrito en la nube."; } throw e.message == "existe" ? new Error("Cancelado.") : e; } };
document.addEventListener("click", async e => {
  const i = e.target.id, d = e.target.dataset;
  if (d.dt) { delete AJ.tipos[d.dt]; saveAJ(); renAj(); render(); }
  else if (i == "at") { AJ.tipos["tipo_" + Date.now().toString(36)] = { nombre: "Nuevo tipo", eta: null, cos: null, fuente: "" }; saveAJ(); renAj(); }
  else if (i == "ae") dl(JSON.stringify({ constantes: AJ.constantes, formulas: AJ.formulas, tipos: AJ.tipos }, null, 2), "ajustes.json", "application/json");
  else if (i == "ar") { if (confirm("¿Restaurar constantes, fórmulas y tipos de fábrica?")) { AJ = base(); saveAJ(); renAj(); render(); } }
  else if (i == "gp") nube(n => guardar(n, "proyectos/" + slug() + ".json", JSON.stringify(P, null, 2)));
  else if (i == "gl") nube(async n => { const l = await n.listar(); $("gs").innerHTML = l.map(x => `<option>${esc(x)}</option>`).join(""); return l.length + " proyecto(s) en la nube."; });
  else if (i == "go") nube(async n => { const t = await n.leer("proyectos/" + $("gs").value); if (t === null) throw new Error("No existe."); const p = JSON.parse(t), er = validar(p); if (er.length) throw new Error(er[0]); P = p; render(); return "Proyecto abierto: " + p.meta.nombre; });
  else if (i == "ga") nube(n => guardar(n, "ajustes.json", JSON.stringify({ constantes: AJ.constantes, formulas: AJ.formulas, tipos: AJ.tipos }, null, 2)));
  else if (i == "gc") nube(async n => { const t = await n.leer("ajustes.json"); if (t === null) throw new Error("No hay ajustes en la nube."); AJ = { ...base(), ...JSON.parse(t) }; saveAJ(); renAj(); render(); return "Ajustes cargados."; });
});
document.addEventListener("change", e => {
  const t = e.target, d = t.dataset;
  if (d.c) { AJ.constantes[d.c] = +t.value; saveAJ(); render(); }
  else if (d.fm) { try { compilar(t.value, Object.keys(AJ.constantes)); AJ.formulas[d.fm] = t.value; $("fe_" + d.fm).textContent = ""; saveAJ(); render(); } catch (er) { $("fe_" + d.fm).textContent = er.message; } }
  else if (d.tp) { const x = AJ.tipos[d.tp], v = t.value; x[d.q] = d.q == "eta" ? (v === "" ? null : +v > 1 ? +v / 100 : +v) : d.q == "cos" ? (v === "" ? null : +v) : v; saveAJ(); render(); }
  else if (t.id == "ai") t.files[0].text().then(s => { AJ = { ...base(), ...JSON.parse(s) }; saveAJ(); renAj(); render(); }).catch(() => alert("Archivo no válido."));
});
const base = () => ({ constantes: { ...DEF.constantes }, formulas: { ...DEF.formulas }, tipos: structuredClone(BASE) });
const vista = n => { $("v0").hidden = n != 0; $("v1").hidden = n != 1; $("n0").className = n ? "s" : ""; $("n1").className = n ? "" : "s"; if (n) renAj(); };
$("n0").onclick = () => vista(0); $("n1").onclick = () => vista(1);
fetch("data/tipicos.json").then(r => r.json()).then(j => { BASE = Object.fromEntries(Object.entries(j).filter(([k]) => k[0] != "_")); }).catch(() => {})
  .finally(() => { const s = LS("ajustes", null); AJ = { ...base(), ...(s || {}) }; AJ.constantes = { ...DEF.constantes, ...AJ.constantes }; AJ.formulas = { ...DEF.formulas, ...AJ.formulas }; render(); });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
