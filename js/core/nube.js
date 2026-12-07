// Almacenamiento en la nube vía API de contenidos de GitHub. Interfaz: leer / escribir / listar.
// Para otro backend, reemplazar este archivo manteniendo esas tres funciones.
const b64e = s => { let r = ""; new TextEncoder().encode(s).forEach(x => r += String.fromCharCode(x)); return btoa(r); };
const b64d = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, "")), c => c.charCodeAt(0)));
export function crearNube({ repo, rama = "main", carpeta = "electrica", token }, fx = (...a) => fetch(...a)) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo || "") || !token) throw new Error("Falta repositorio (usuario/repo) o token.");
  const h = { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" }, shas = {};
  const ruta = n => [carpeta, n].filter(Boolean).join("/");
  const url = p => `https://api.github.com/repos/${repo}/contents/` + p.split("/").map(encodeURIComponent).join("/");
  async function leer(n) {
    const r = await fx(url(ruta(n)) + "?ref=" + encodeURIComponent(rama), { headers: h });
    if (r.status == 404) return null; if (!r.ok) throw new Error("GitHub respondió " + r.status);
    const j = await r.json(); shas[n] = j.sha; return b64d(j.content);
  }
  async function escribir(n, texto, { forzar = false, msg } = {}) {
    if (!(n in shas)) { const ex = await leer(n); if (ex !== null && !forzar) throw new Error("existe"); }
    const body = { message: msg || "Actualiza " + n, content: b64e(texto), branch: rama, ...(shas[n] ? { sha: shas[n] } : {}) };
    const r = await fx(url(ruta(n)), { method: "PUT", headers: { ...h, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (r.status == 409 || r.status == 422) throw new Error("Conflicto: el archivo cambió en la nube. Cárgalo de nuevo antes de guardar.");
    if (!r.ok) throw new Error("GitHub respondió " + r.status);
    shas[n] = (await r.json()).content.sha; return true;
  }
  async function listar(dir = "proyectos") {
    const r = await fx(url(ruta(dir)) + "?ref=" + encodeURIComponent(rama), { headers: h });
    if (r.status == 404) return []; if (!r.ok) throw new Error("GitHub respondió " + r.status);
    return (await r.json()).filter(x => x.type == "file" && x.name.endsWith(".json")).map(x => x.name);
  }
  return { leer, escribir, listar };
}
