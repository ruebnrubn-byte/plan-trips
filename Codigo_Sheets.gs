// Plan de control de trips
// Guarda en este Google Sheets toda la información de la herramienta:
//   Plan       → programación, labores hechas, camas programadas y ejecutadas, variedades
//   Monitoreo  → tablas de monitoreo (incidencia, trips por botón, daño…)
//   Conteo     → conteos de trips y larvas por cama
//   Catálogo   → bloques, camas y variedades · Ajustes → nombre de la finca
// La herramienta (página web) no lleva ningún dato de la finca: todo se lee de aquí.
// No guarda conteos ni monitoreos repetidos.
const HOJA = 'Conteo';
const ENC = ['ID','Bloque','Fecha','Cama','Trips','Larvas','Semana','Año','Tipo de estrategia'];
const HOJA_P = 'Plan';
const ENC_P = ['Clave','Valor','Fecha','Semana','Año','Bloque','Detalle','Actualizado'];
const HOJA_M = 'Monitoreo';
const ENC_M = ['Fecha','Bloque','Variedad','Camas','% incidencia trips','Trips por botón','Larvas por adulto','% daño por trips','% área con trips o daño'];

function hojaDe_(nombre, enc, texto) {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  let h = libro.getSheetByName(nombre);
  if (!h) {
    h = libro.insertSheet(nombre);
    h.appendRow(enc);
    h.setFrozenRows(1);
    if (texto) h.getRange(texto).setNumberFormat('@'); // texto: conserva 01, fechas y claves
  }
  return h;
}
const hoja_ = () => hojaDe_(HOJA, ENC, 'A:C');
const hojaP_ = () => hojaDe_(HOJA_P, ENC_P, 'A:A');
const hojaM_ = () => hojaDe_(HOJA_M, ENC_M, 'A:C');
const zona_ = () => SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
const filas_ = h => h.getLastRow() < 2 ? [] : h.getRange(2, 1, h.getLastRow() - 1, h.getLastColumn()).getValues();

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function bloque_(b) {
  b = String(b).trim().replace(/^(bloque|b)\s*/i, '').toUpperCase();
  return /^\d($|T)/.test(b) ? '0' + b : b;
}
function fecha_(f, zona) {
  return f instanceof Date ? Utilities.formatDate(f, zona, 'yyyy-MM-dd') : String(f).trim();
}
const num_ = v => (v === '' || v === null || v === undefined || isNaN(Number(v))) ? null : Number(v);

/* ---------- conteos ---------- */
function llaveC_(bloque, fecha, cama, trips, larvas, zona) {
  return [bloque_(bloque), fecha_(fecha, zona), Number(cama), Number(trips), Number(larvas)].join('|');
}
function guardarConteos_(filas) {
  const h = hoja_(), zona = zona_();
  const datos = filas_(h).filter(r => r[0] !== '');
  const ids = new Set(datos.map(r => String(r[0])));
  const llaves = new Set(datos.map(r => llaveC_(r[1], r[2], r[3], r[4], r[5], zona)));
  const nuevas = [], repetidos = [];
  filas.forEach(f => {
    const id = String(f.id), k = llaveC_(f.bloque, f.fecha, f.cama, f.trips, f.larvas, zona);
    if (ids.has(id)) return;                          // ya subido antes
    if (llaves.has(k)) { repetidos.push(id); return; } // mismo conteo con otro ID
    ids.add(id); llaves.add(k);
    nuevas.push([id, bloque_(f.bloque), f.fecha, f.cama, f.trips, f.larvas, f.semana, f.anio, f.tipo]);
  });
  if (nuevas.length) {
    const inicio = h.getLastRow() + 1;
    h.getRange(inicio, 1, nuevas.length, 3).setNumberFormat('@');
    h.getRange(inicio, 1, nuevas.length, ENC.length).setValues(nuevas);
  }
  return { ids: filas.map(f => String(f.id)), repetidos: repetidos, nuevas: nuevas.length };
}
function leerConteos_() {
  const zona = zona_();
  return filas_(hoja_()).filter(r => r[0]).map(r => ({
    id: String(r[0]), bloque: r[1], fecha: fecha_(r[2], zona),
    cama: r[3], trips: r[4], larvas: r[5], tipo: r[8]
  }));
}

/* ---------- plan (una fila por dato anotado) ---------- */
function aplicarPlan_(cambios) {
  if (!cambios || !cambios.length) return 0;
  const h = hojaP_(), datos = filas_(h).filter(r => r[0] !== ''), pos = {};
  datos.forEach((r, i) => pos[String(r[0])] = i);
  const borrar = new Set(), ahora = new Date();
  cambios.forEach(c => {
    const k = String(c.k);
    if (c.borrar) { if (k in pos) borrar.add(pos[k]); return; }
    const fila = [k, c.v === null || c.v === undefined ? '' : c.v, c.fecha || '', c.semana || '', c.anio || '', c.bloque || '', c.detalle || '', ahora];
    if (k in pos) { datos[pos[k]] = fila; borrar.delete(pos[k]); }
    else { pos[k] = datos.length; datos.push(fila); }
  });
  const final = datos.filter((r, i) => !borrar.has(i)).map(r => r.slice(0, ENC_P.length));
  const antes = h.getLastRow() - 1;
  if (antes > 0) h.getRange(2, 1, antes, ENC_P.length).clearContent();
  if (final.length) {
    h.getRange(2, 1, final.length, 1).setNumberFormat('@');
    h.getRange(2, 3, final.length, 1).setNumberFormat('@');
    h.getRange(2, 1, final.length, ENC_P.length).setValues(final);
  }
  return cambios.length;
}
function leerPlan_() {
  const o = {};
  filas_(hojaP_()).forEach(r => { if (r[0] !== '') o[String(r[0])] = r[1]; });
  return o;
}

/* ---------- monitoreo ---------- */
function llaveM_(x) {
  return [x.f, bloque_(x.b), String(x.v || '').trim(), num_(x.camas), num_(x.inc), num_(x.bot), num_(x.dano)].join('|');
}
function leerMon_() {
  const zona = zona_();
  return filas_(hojaM_()).filter(r => r[0] !== '').map(r => ({
    f: fecha_(r[0], zona), b: bloque_(r[1]), v: String(r[2]), camas: num_(r[3]),
    inc: num_(r[4]), bot: num_(r[5]), lpa: num_(r[6]), dano: num_(r[7]), area: num_(r[8])
  }));
}
function guardarMon_(lista) {
  if (!lista || !lista.length) return 0;
  const h = hojaM_(), ya = new Set(leerMon_().map(llaveM_)), nuevas = [];
  const v = x => x === null || x === undefined ? '' : x;
  lista.forEach(x => {
    if (!x || !/^\d{4}-\d{2}-\d{2}$/.test(x.f)) return;
    const k = llaveM_(x); if (ya.has(k)) return; ya.add(k);
    nuevas.push([x.f, bloque_(x.b), String(x.v || ''), v(x.camas), v(x.inc), v(x.bot), v(x.lpa), v(x.dano), v(x.area)]);
  });
  if (nuevas.length) {
    const inicio = h.getLastRow() + 1;
    h.getRange(inicio, 1, nuevas.length, 3).setNumberFormat('@');
    h.getRange(inicio, 1, nuevas.length, ENC_M.length).setValues(nuevas);
  }
  return nuevas.length;
}

/* ---------- catálogo: bloques, camas y variedades de la finca ---------- */
// Pestaña "Catálogo": una fila por bloque, en el orden en que aparecen en el plan.
// Pestaña "Ajustes": celda B1 = nombre de la finca.
const HOJA_K = 'Catálogo';
const ENC_K = ['Bloque','Camas','Variedades (separadas por coma)'];
const HOJA_A = 'Ajustes';
function leerCat_() {
  const libro = SpreadsheetApp.getActiveSpreadsheet(), h = libro.getSheetByName(HOJA_K);
  if (!h) return null;
  const bloques = filas_(h).filter(r => String(r[0]).trim() !== '').map(r => ({
    bloque: bloque_(r[0]), camas: Number(r[1]) || 0,
    variedades: String(r[2] || '').split(',').map(s => s.trim()).filter(String)
  }));
  if (!bloques.length) return null;
  const a = libro.getSheetByName(HOJA_A), finca = a ? String(a.getRange(1, 2).getValue() || '').trim() : '';
  return { finca: finca || 'Finca', bloques: bloques };
}
function guardarCat_(c) {
  if (!c || !c.bloques || !c.bloques.length || leerCat_()) return false; // nunca reemplaza un catálogo que ya existe
  const libro = SpreadsheetApp.getActiveSpreadsheet(), h = hojaDe_(HOJA_K, ENC_K, 'A:A');
  const filas = c.bloques.map(b => [bloque_(b.bloque), Number(b.camas) || 0, (b.variedades || []).join(', ')]);
  h.getRange(2, 1, filas.length, 1).setNumberFormat('@');
  h.getRange(2, 1, filas.length, ENC_K.length).setValues(filas);
  const a = libro.getSheetByName(HOJA_A) || libro.insertSheet(HOJA_A);
  a.getRange(1, 1, 1, 2).setValues([['Nombre de la finca', String(c.finca || '')]]);
  return true;
}

/* ---------- entrada desde la herramienta ---------- */
function doPost(e) {
  const candado = LockService.getScriptLock();
  candado.waitLock(30000);
  try {
    const p = JSON.parse(e.postData.contents), r = { ok: true, ids: [], repetidos: [], nuevas: 0 };
    if (p.filas && p.filas.length) Object.assign(r, guardarConteos_(p.filas));
    if (p.accion === 'catalogo' || p.accion === 'sincronizar') {
      guardarCat_(p.catalogo);
      r.catalogo = leerCat_();
    }
    if (p.accion === 'sincronizar') {
      r.planGuardados = aplicarPlan_(p.plan);
      r.monNuevos = guardarMon_(p.monitoreo);
      r.plan = leerPlan_();
      r.monitoreo = leerMon_();
      r.conteos = leerConteos_();
    }
    return json_(r);
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    candado.releaseLock();
  }
}

function doGet() {
  return json_({ ok: true, catalogo: leerCat_(), filas: leerConteos_(), plan: leerPlan_(), monitoreo: leerMon_() });
}
