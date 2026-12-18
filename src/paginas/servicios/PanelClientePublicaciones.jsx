import { Component, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import ArchivosPedido, { subirArchivosSemana } from "./ArchivosPedido";
import {
  ArrowRight, ChevronDown, ExternalLink, LogOut,
  RefreshCw, ShieldCheck, UserRound, Globe, Send,
  Check, ChevronLeft, ChevronRight, CloudUpload, FileImage, Film, Images, Camera, Video,
  Heart, MessageCircle, MoreHorizontal, ThumbsUp, Trash2, Landmark, Link2,
} from "lucide-react";

// Diseño del panel de cliente. Las rutas, los contratos de API y las autorizaciones
// Los pagos reales se gestionan por separado del cron y de la prueba gratuita.
const LOGOS = {
  threads: "/threads.png",
  instagram: "/instagram.jpeg",
  facebook: "/facebook.png",
};

function LogoRed({ red, size = 22 }) {
  return <img
    src={LOGOS[red]}
    alt={red === "instagram" ? "Instagram" : "Facebook"}
    loading="lazy"
    width={size}
    height={size}
    className="shrink-0 object-contain"
    style={{ width: size, height: size }}
  />;
}

const BASE = "/servicios/publicacion-automatica";
const API = "/api/servicios/clientes/panel";
const API_INSTAGRAM = "/api/servicios/meta/pedidos/instagram";
const PEDIDO_SESION = "pedido-publicaciones-transferencia-v1";
const VALIDAR_PEDIDO = /^SER-[a-f0-9-]{36}$/i;
const VALIDAR_CLAVE = /^[a-f0-9]{64}$/i;
const BTN = "inline-flex min-h-7 items-center justify-center gap-1.5 rounded-sm px-2.5 py-1 text-[11px] font-medium transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul disabled:cursor-not-allowed disabled:opacity-50";
const BTN_PRIMARIO = `${BTN} border border-azul bg-azul text-white shadow-boton-azul hover:border-azul-hover hover:bg-azul-hover active:bg-azul-oscuro`;
const BTN_HOJA = `${BTN} border border-hoja bg-hoja text-white hover:border-[#4E8A67] hover:bg-[#4E8A67]`;
const BTN_SECUNDARIO = `${BTN} border border-borde bg-white text-tinta hover:border-slate-300 hover:bg-slate-50`;
const CARD = "rounded-sm border border-borde bg-white shadow-fintech";
const CAMPO = "w-full min-h-9 rounded-sm border border-borde bg-white px-3 py-1.5 text-sm text-tinta outline-none focus:border-azul focus:ring-2 focus:ring-azul-super-claro";

const ESTADOS = {
  pendiente: "Pendiente", confirmado: "Confirmado", conectada: "Conectada",
  no_requerido: "Sin pago durante la prueba", pendiente_activacion: "Sin comenzar",
  prueba_en_preparacion: "En preparación", pendiente_carga: "Faltan archivos",
  pendiente_revision: "En revisión", aprobados: "Aprobados",
  sin_activar: "Sin activar", activo: "Activo", activado: "Activo",
  en_curso: "En curso", finalizado: "Finalizado", completado: "Completado",
  pendiente_preparacion: "Por preparar", pendiente_vinculacion: "Sin conectar",
  verificando: "En verificación", verificando_comprobante: "Revisando comprobante",
  verificando_pago: "Verificando pago", completando_operacion: "Pago confirmado",
  pendiente_comprobante: "Esperando comprobante", pendiente_paypal: "Esperando comprobante", rechazado: "Requiere corrección",
  correccion_solicitada: "Requiere corrección", aprobado: "Aprobado",
  aprobado_tecnicamente: "Aprobado técnicamente", programado: "Programado",
  publicado: "Publicado", error: "Requiere atención",
};
function estado(valor) { return ESTADOS[valor] || String(valor || "Pendiente").replace(/_/g, " "); }
function redLabel(red) { return red === "instagram" ? "Instagram" : "Facebook"; }
const NOMBRES_DIAS_SEMANA = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const MESES_ABREV = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
function parseFechaFlexible(v) {
  if (!v) return null;
  if (v instanceof Date) return isNaN(v) ? null : v;
  if (typeof v === "number") { const d = new Date(v); return isNaN(d) ? null : d; }
  if (typeof v === "string") {
    const s = v.trim();
    const dm = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (dm) { const d = new Date(+dm[3], +dm[2] - 1, +dm[1], 12, 0, 0); return isNaN(d) ? null : d; }
    const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) { const d = new Date(+iso[1], +iso[2] - 1, +iso[3], 12, 0, 0); return isNaN(d) ? null : d; }
    const d = new Date(s);
    return isNaN(d) ? null : d;
  }
  return null;
}
function fechaDeDiaEnSemana(dia, base, zona) {
  if (!dia) return dia;
  const indiceDia = { "Domingo": 0, "Lunes": 1, "Martes": 2, "Miércoles": 3, "Jueves": 4, "Viernes": 5, "Sábado": 6 };
  const objetivo = indiceDia[dia];
  const parsed = parseFechaFlexible(base);
  if (objetivo === undefined || !parsed) return dia;
  try {
    const d = new Date(parsed.getTime());
    d.setUTCHours(12, 0, 0, 0);
    d.setUTCDate(d.getUTCDate() + ((objetivo - d.getUTCDay() + 7) % 7));
    const fecha = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", ...(zona ? { timeZone: zona } : {}) }).format(d);
    return `${dia}, ${fecha}`;
  } catch { return dia; }
}
function esAprobado(valor) { return ["aprobado", "aprobado_tecnicamente", "aprobados"].includes(valor); }
function tonoEstado(valor) {
  if (["sin_activar","pendiente","pendiente_activacion","no_requerido"].includes(valor)) return "border-naranja bg-white text-naranja-texto";
  if (esAprobado(valor) || ["publicado", "conectada", "confirmado","activo","activado","en_curso"].includes(valor)) return "border-hoja bg-hoja-bg text-hoja-texto";
  if (["rechazado", "correccion_solicitada", "error"].includes(valor)) return "border-aviso-borde bg-aviso-bg text-aviso";
  return "border-naranja bg-naranja-bg text-naranja-texto";
}
function Etiqueta({ valor, texto, color }) {
  return <span className={`inline-flex max-w-full items-center rounded-sm border px-2.5 py-1 text-[11px] font-medium ${(color || tonoEstado(valor))}`}>
    {texto || estado(valor)}
  </span>;
}
function CampoInfo({ etiqueta, valor }) {
  return <div className="min-w-0">
    <p className="text-[11px] text-tinta-apagado">{etiqueta}</p>
    <p className="mt-0.5 break-words text-xs font-medium text-tinta">{valor}</p>
  </div>;
}

const ZONAS_DISPONIBLES = [
  { pais: "Argentina", capital: "America/Argentina/Buenos_Aires", zonas: [["America/Argentina/Buenos_Aires", "Buenos Aires"]] },
  { pais: "Belice", capital: "America/Belize", zonas: [["America/Belize", "Belmopán"]] },
  { pais: "Bolivia", capital: "America/La_Paz", zonas: [["America/La_Paz", "La Paz"]] },
  { pais: "Brasil", capital: "America/Sao_Paulo", zonas: [
    ["America/Noronha", "Fernando de Noronha"],
    ["America/Manaus", "Manaos"],
    ["America/Rio_Branco", "Rio Branco"],
    ["America/Sao_Paulo", "São Paulo (Brasilia y la mayor parte del país)"],
  ] },
  { pais: "Chile", capital: "America/Santiago", zonas: [
    ["America/Coyhaique", "Aysén / Coyhaique"],
    ["Pacific/Easter", "Isla de Pascua (Rapa Nui)"],
    ["America/Punta_Arenas", "Magallanes / Punta Arenas"],
    ["America/Santiago", "Santiago (zona central)"],
  ] },
  { pais: "Colombia", capital: "America/Bogota", zonas: [["America/Bogota", "Bogotá"]] },
  { pais: "Costa Rica", capital: "America/Costa_Rica", zonas: [["America/Costa_Rica", "San José"]] },
  { pais: "Cuba", capital: "America/Havana", zonas: [["America/Havana", "La Habana"]] },
  { pais: "Ecuador", capital: "America/Guayaquil", zonas: [
    ["Pacific/Galapagos", "Islas Galápagos"],
    ["America/Guayaquil", "Quito / Guayaquil (continental)"],
  ] },
  { pais: "El Salvador", capital: "America/El_Salvador", zonas: [["America/El_Salvador", "San Salvador"]] },
  { pais: "España", capital: "Europe/Madrid", zonas: [
    ["Atlantic/Canary", "Islas Canarias"],
    ["Europe/Madrid", "Madrid (península y Baleares)"],
  ] },
  { pais: "Estados Unidos", capital: "America/New_York", zonas: [
    ["America/Anchorage", "Alaska"],
    ["America/Chicago", "Central (Chicago / Dallas)"],
    ["America/Denver", "Montaña (Denver)"],
    ["America/New_York", "Este (Nueva York / Miami)"],
    ["Pacific/Honolulu", "Hawái"],
    ["America/Los_Angeles", "Pacífico (Los Ángeles)"],
    ["America/Phoenix", "Arizona (Phoenix, sin horario de verano)"],
  ] },
  { pais: "Guatemala", capital: "America/Guatemala", zonas: [["America/Guatemala", "Ciudad de Guatemala"]] },
  { pais: "Haití", capital: "America/Port-au-Prince", zonas: [["America/Port-au-Prince", "Puerto Príncipe"]] },
  { pais: "Honduras", capital: "America/Tegucigalpa", zonas: [["America/Tegucigalpa", "Tegucigalpa"]] },
  { pais: "México", capital: "America/Mexico_City", zonas: [
    ["America/Tijuana", "Baja California (Tijuana)"],
    ["America/Cancun", "Cancún (Quintana Roo)"],
    ["America/Chihuahua", "Chihuahua (interior)"],
    ["America/Ciudad_Juarez", "Ciudad Juárez (frontera)"],
    ["America/Matamoros", "Frontera noreste (Matamoros)"],
    ["America/Mazatlan", "Pacífico (Mazatlán / Sinaloa)"],
    ["America/Mexico_City", "Zona centro (Ciudad de México)"],
    ["America/Hermosillo", "Sonora (Hermosillo)"],
  ] },
  { pais: "Nicaragua", capital: "America/Managua", zonas: [["America/Managua", "Managua"]] },
  { pais: "Panamá", capital: "America/Panama", zonas: [["America/Panama", "Ciudad de Panamá"]] },
  { pais: "Paraguay", capital: "America/Asuncion", zonas: [["America/Asuncion", "Asunción"]] },
  { pais: "Perú", capital: "America/Lima", zonas: [["America/Lima", "Lima"]] },
  { pais: "Puerto Rico", capital: "America/Puerto_Rico", zonas: [["America/Puerto_Rico", "San Juan"]] },
  { pais: "República Dominicana", capital: "America/Santo_Domingo", zonas: [["America/Santo_Domingo", "Santo Domingo"]] },
  { pais: "Uruguay", capital: "America/Montevideo", zonas: [["America/Montevideo", "Montevideo"]] },
  { pais: "Venezuela", capital: "America/Caracas", zonas: [["America/Caracas", "Caracas"]] },
].sort((a, b) => a.pais.localeCompare(b.pais, "es", { sensitivity: "base" }));

// Configuración de la semana dentro del panel: no se navega a otra página.
const DIAS_SEMANA = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const HORAS_SEMANA = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00", "21:00", "22:00"];
// Formato 24 horas (definido arriba para evitar problemas de scope)
const FORMATO_TEXTO = { "1:1": "1080x1080 (1:1)", "4:5": "1080x1350 (4:5)", "9:16": "1080x1920 (9:16)" };
const a12h = h => { const m = /^(\d{2}):([0-5]\d)$/.exec(h || ""); if (!m) return h || "Hora por confirmar"; return `${m[1]}:${m[2]} hs`; }; // 24 horas: 14:00 hs

// --- Regla de dias: hoy nunca se publica. Corte diario 18:00 hora Argentina ---
// Antes de las 18:00 (hora Argentina) al enviar: primer dia elegible = manana.
// Despues de las 18:00 (hora Argentina) al enviar: primer dia elegible = pasado manana.
// El corte se reinicia a las 00:00: enviar lunes 02:00 permite martes, no miercoles.
// Se mide al enviar, no al registrarse. +4h como red de seguridad.
function partesEnZona(fecha, zona) {
  const partes = new Intl.DateTimeFormat("es-AR", { timeZone: zona, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(fecha);
  const v = Object.fromEntries(partes.map(p => [p.type, p.value]));
  return { anio: Number(v.year), mes: Number(v.month), dia: Number(v.day), hora: Number(v.hour), minuto: Number(v.minute) };
}
function primerDiaElegible(zona = "America/Argentina/Buenos_Aires") {
  const z = partesEnZona(new Date(), zona);
  const d = new Date(Date.UTC(z.anio, z.mes - 1, z.dia, 12)); // mediodia UTC = mismo dia civil en la zona del cliente
  d.setUTCDate(d.getUTCDate() + (z.hora >= 18 ? 2 : 1));
  return d.getTime();
}
function instanteEnZona(fechaMediodiaUTC, hh, mm, zona = "America/Argentina/Buenos_Aires") {
  // Convierte una fecha civil + hora local en la zona del cliente a instante UTC,
  // sin asumir +3 de Argentina. Sirve para todas las zonas de LATAM a EE.UU. + Espana.
  const y = fechaMediodiaUTC.getUTCFullYear(), m = fechaMediodiaUTC.getUTCMonth(), d = fechaMediodiaUTC.getUTCDate();
  let candidato = Date.UTC(y, m, d, hh, mm);
  for (let i = 0; i < 5; i++) {
    const pz = partesEnZona(new Date(candidato), zona);
    const visto = Date.UTC(pz.anio, pz.mes - 1, pz.dia, pz.hora, pz.minuto);
    const esperado = Date.UTC(y, m, d, hh, mm);
    if (visto === esperado) return candidato;
    candidato += esperado - visto;
  }
  return candidato;
}
function fechaParaDiaISO(dia, base = null, zona = "America/Argentina/Buenos_Aires") {
  const indiceDia = { "Domingo": 0, "Lunes": 1, "Martes": 2, "Miércoles": 3, "Jueves": 4, "Viernes": 5, "Sábado": 6 };
  const objetivo = indiceDia[dia];
  if (objetivo === undefined) return null;
  // Ventana de esta semana: si es pagada, empieza al terminar la anterior; si no, en el primer día elegible.
  // Si el cliente configura tarde, nunca puede empezar en el pasado: se usa el mayor de los dos.
  const inicio = new Date(Math.max(base || 0, primerDiaElegible(zona)));
  inicio.setUTCHours(12, 0, 0, 0); // mediodía UTC = mismo día en Argentina
  inicio.setUTCDate(inicio.getUTCDate() + ((objetivo - inicio.getUTCDay() + 7) % 7));
  return inicio;
}
function esDiaBloqueado(dia) {
  // El nombre del día se refiere a la ventana de 7 días de ESTA semana (gratuita o pagada posterior).
  // Ej: si hoy es martes 25 a las 21:00, "Miércoles" en la gratuita es el 3 dic, no el 26. Por eso ningún nombre se bloquea.
  return false;
}
function validarPrimerDia(contenidos, base = null, zona = "America/Argentina/Buenos_Aires") {
  const ahora = new Date();
  const arg = partesEnZona(ahora, zona);
  const hoyArg = new Date(Date.UTC(arg.anio, arg.mes - 1, arg.dia)).getUTCDay();
  const despuesCorte = arg.hora >= 18;
  const indiceDia = { "Domingo": 0, "Lunes": 1, "Martes": 2, "Miércoles": 3, "Jueves": 4, "Viernes": 5, "Sábado": 6 };
  for (let k = 0; k < contenidos.length; k++) {
    const c = contenidos[k];
    const objetivo = indiceDia[c.dia];
    if (objetivo === undefined) continue;
    const fechaReal = fechaParaDiaISO(c.dia, base, zona);
    if (!fechaReal) continue;
    const [hh, mm] = String(c.hora || "09:00").split(":").map(Number);
    const pub = new Date(instanteEnZona(fechaReal, hh, mm, zona)); // hora local del cliente -> UTC
    if (pub.getTime() < ahora.getTime() + 4 * 3600 * 1000) return `Contenido ${k + 1}: tiene que quedar a más de 4 horas del envío. Elegí un horario más tarde o un día posterior.`;
  }
  return "";
}
// --- Fechas de semana (solo presentación, no cambian la programación) ---
// "Del 19 nov al 26 nov · 7 días" a partir de inicio/fin que ya devuelve el servidor.
const formatoRango = (inicio, fin, zona) => {
  try {
    if (!inicio || !fin) return "";
    const di = new Date(inicio), df = new Date(fin);
    if (!Number.isFinite(di.getTime()) || !Number.isFinite(df.getTime())) return "";
    const fmt = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", ...(zona ? { timeZone: zona } : {}) });
    const dfMuestra = new Date(df.getTime() - 86400000);
    return `Del ${fmt.format(di)} al ${fmt.format(dfMuestra)} · 7 días`;
  } catch { return ""; }
};
const textoQuedan = (fin, zona) => {
  try {
    if (!fin) return "";
    const d = new Date(fin); if (!Number.isFinite(d.getTime())) return "";
    const dias = Math.min(7, Math.ceil((d.getTime() - Date.now()) / 86400000));
    const termina = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", ...(zona ? { timeZone: zona } : {}) }).format(new Date(d.getTime() - 86400000));
    if (dias <= 0) return `Termina hoy a las 23:59 hs · ${termina}`;
    if (dias === 1) return `Queda 1 día · Termina el ${termina} a las 23:59 hs`;
    return `Quedan ${dias} días · Termina el ${termina} a las 23:59 hs`;
  } catch { return ""; }
};
// Próxima fecha real de un día de semana (ej: "jueves 19 nov") según la zona del cliente.
// Solo para mostrar en el desplegable; la fecha definitiva la confirma Administración al activar.
const fechaParaDia = (dia, zona, base = null) => {
  if (!dia) return "";
  try {
    const fmtDia = new Intl.DateTimeFormat("es-AR", { weekday: "long", ...(zona ? { timeZone: zona } : {}) });
    const fmtFecha = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", ...(zona ? { timeZone: zona } : {}) });
    const fechaReal = fechaParaDiaISO(dia, base, zona);
    if (fechaReal) return fmtFecha.format(fechaReal);
  } catch {}
  return "";
};
const etiquetaDiaConFecha = (dia, zona, base = null) => {
  const f = fechaParaDia(dia, zona, base);
  return f ? `${String(dia).toLowerCase()} ${f}` : String(dia).toLowerCase();
};
// Días ordenados por próxima fecha real (hoy primero), no por Lunes-Domingo fijo.
// Horarios disponibles para un día: si es hoy, solo los que tienen 4h o más de margen.
const esDiaHoy = (dia, zona, base = null) => {
  try {
    const fechaReal = fechaParaDiaISO(dia, base, zona);
    if (!fechaReal) return false;
    const hoy = partesEnZona(new Date(), zona || "America/Argentina/Buenos_Aires");
    const f = partesEnZona(fechaReal, zona || "America/Argentina/Buenos_Aires");
    return hoy.anio === f.anio && hoy.mes === f.mes && hoy.dia === f.dia;
  } catch { return false; }
};
const horasDisponiblesParaDia = (dia, zona, base = null) => {
  try {
    if (!esDiaHoy(dia, zona, base)) return HORAS_SEMANA;
    const limite = Date.now() + 4 * 3600000;
    const disp = HORAS_SEMANA.filter(h => {
      const [hh, mm] = String(h).split(":").map(Number);
      const t = new Date(); t.setHours(hh || 0, mm || 0, 0, 0);
      return t.getTime() >= limite;
    });
    return disp.length ? disp : HORAS_SEMANA;
  } catch { return HORAS_SEMANA; }
};
const diasEnOrdenCronologico = (zona, base = null) => {
  const deltaParaDia = (dia) => {
    try {
      const fmtDia = new Intl.DateTimeFormat("es-AR", { weekday: "long", ...(zona ? { timeZone: zona } : {}) });
      const fechaReal = fechaParaDiaISO(dia, base, zona);
      if (fechaReal) return Math.round((fechaReal.getTime() - Math.max(base || 0, primerDiaElegible(zona))) / 86400000);
    } catch {}
    return 7;
  };
  return [...DIAS_SEMANA].sort((a, b) => deltaParaDia(a) - deltaParaDia(b));
};
// Próximo contenido con fecha definitiva futura, ordenado por fecha.
const textoProximoContenido = (contenidos, zona) => {
  try {
    if (!Array.isArray(contenidos) || !contenidos.length) return "";
    const ahora = Date.now();
    const futuros = contenidos.map((c, i) => {
      if (!c || typeof c !== "object") return null;
      const t = Date.parse(c.fechaHoraDefinitiva || c.fechaProgramada || c.programadoPara || "");
      return { c, i, t };
    }).filter(x => x && Number.isFinite(x.t) && x.t > ahora).sort((a, b) => a.t - b.t);
    if (!futuros.length) return "";
    const { c, i } = futuros[0];
    const fecha = (() => { try { return fechaContenido(c, zona); } catch { return ""; } })();
    if (!fecha) return "";
    return `Próximo: Contenido ${i + 1} · ${fecha}`;
  } catch { return ""; }
};

const SEMANA_BASE = [
  ["reel", "Lunes", "18:00"], ["carrusel", "Miércoles", "18:00"],
  ["imagen", "Viernes", "18:00"], ["reel", "Domingo", "18:00"],
];
const crearSemana = () => SEMANA_BASE.map(([tipo, dia, hora], i) => ({
  id: `contenido-${i + 1}`, tipo, dia, hora,
  formato: tipo === "reel" ? "9:16" : "4:5", descripcion: "",
  ctaInstagram: "", ctaFacebook: "", urlFacebook: "", hashtags: "", archivos: [],
}));

function MiniaturaArchivo({ archivo, tipo, onQuitar, sinEdicion }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!archivo) { setUrl(""); return; }
    if (tipo !== "reel") {
      const lector = new FileReader();
      lector.onload = () => { setUrl(String(lector.result || "")); };
      lector.readAsDataURL(archivo);
      return;
    }
    const nueva = URL.createObjectURL(archivo);
    setUrl(nueva);
    return () => URL.revokeObjectURL(nueva);
  }, [archivo, tipo]);
  return <div className="group relative rounded-md border border-borde bg-white p-1">
    {tipo === "reel"
      ? <><video className="h-12 w-12 object-cover rounded-md" src={url} muted playsInline preload="auto" onLoadedMetadata={(e) => { e.currentTarget.currentTime = 0.1; }} />
        <span className="absolute bottom-1 left-1 rounded-md bg-black/65 px-1 py-px text-[9px] font-medium text-white">Video</span></>
      : <img className="h-12 w-12 object-cover rounded-md" src={url} alt={archivo.name} />}
    <button type="button" aria-label={`Quitar ${archivo.name}`} disabled={sinEdicion} onClick={onQuitar} className="absolute -right-1 -top-1 rounded-full bg-red-600 p-1 text-white disabled:opacity-50"><Trash2 size={10} /></button>
  </div>;
}

function VistaArchivoLocal({ archivo, tipo }) {
  const [url, setUrl] = useState("");
  const [errorPrevia, setErrorPrevia] = useState(false);
  useEffect(() => {
    if (!archivo) { setUrl(""); setErrorPrevia(false); return; }
    setErrorPrevia(false);
    let cancelado = false;
    if (tipo !== "reel") {
      // Imágenes: data URL, nunca se revoca. Así no hay carrera con revokeObjectURL.
      const lector = new FileReader();
      lector.onload = () => { if (!cancelado) setUrl(String(lector.result || "")); };
      lector.onerror = () => { if (!cancelado) setErrorPrevia(true); };
      lector.readAsDataURL(archivo);
      return () => { cancelado = true; };
    }
    const nueva = URL.createObjectURL(archivo);
    setUrl(nueva);
    return () => { cancelado = true; URL.revokeObjectURL(nueva); };
  }, [archivo, tipo]);
  if (!archivo || !url) return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center text-tinta-apagado">
      <FileImage size={28} strokeWidth={1.5} />
      <p className="text-xs leading-5">Elegí {tipo === "reel" ? "un video" : "imágenes"} para ver tu publicación</p>
    </div>
  );
  if (errorPrevia) return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-black px-4 text-center">
      <p className="text-xs leading-5 text-white">No se pudo cargar la vista previa de {archivo?.name || "este archivo"}.</p>
      <p className="text-[11px] leading-4 text-naranja-texto">El archivo está guardado. Volvé a elegirlo si querés verlo de nuevo.</p>
    </div>
  );
  return tipo === "reel"
    ? <video key={url} className="h-full w-full bg-black object-contain" src={url} controls playsInline preload="metadata" aria-label="Vista previa del video" onError={e => { if (e?.target?.src === url) setErrorPrevia(true); }} />
    : <img key={url} className="h-full w-full bg-black object-contain" src={url} alt={archivo.name} onError={e => { if (e?.target?.src === url) setErrorPrevia(true); }} />;
}

// Valida proporción en el panel: si la imagen no coincide con el formato elegido, se rechaza acá,
// no después en admin. Tolerancia 3% por compresión / redondeo.
const RATIO_ESPERADO = { "1:1": 1, "4:5": 0.8, "9:16": 0.5625 };
const medirProporcionArchivo = (archivo, esReel) => new Promise(resolve => {
  const url = URL.createObjectURL(archivo);
  if (esReel) {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => { const w = v.videoWidth || 0, h = v.videoHeight || 0; URL.revokeObjectURL(url); resolve({ w, h, ratio: h ? w / h : 0, duracion: v.duration || 0 }); };
    v.onerror = () => { URL.revokeObjectURL(url); resolve({ w: 0, h: 0, ratio: 0, duracion: 0 }); };
    v.src = url;
  } else {
    const img = new Image();
    img.onload = () => { const w = img.naturalWidth || 0, h = img.naturalHeight || 0; URL.revokeObjectURL(url); resolve({ w, h, ratio: h ? w / h : 0 }); };
    img.onerror = () => { URL.revokeObjectURL(url); resolve({ w: 0, h: 0, ratio: 0 }); };
    img.src = url;
  }
});
class ErrorBoundaryEditor extends Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (this.state.error) {
      return <div className="rounded-sm border border-red-200 bg-red-50 p-4 text-xs text-red-800">
        <p className="font-medium">No se pudo abrir el editor.</p>
        <p className="mt-1 break-words">{String(this.state.error?.message || this.state.error)}</p>
        <button type="button" className="mt-3 rounded-sm border border-borde bg-white px-2.5 py-1.5 text-xs font-medium text-tinta" onClick={() => { this.setState({ error: null }); this.props.onCerrar?.(); }}>Cerrar editor</button>
      </div>;
    }
    return this.props.children;
  }
}
function EditorPrimeraSemana({ perfil, email, alFinalizar, pedidoRenovacion = null, inicioSemana = null }) {
  const baseSemana = inicioSemana ? new Date(inicioSemana).getTime() : null; // fin anterior (exclusivo) = inicio de esta semana
  const modoRenovacion = Boolean(pedidoRenovacion?.id);
  const [redes, setRedes] = useState(() => modoRenovacion ? pedidoRenovacion.redes : ["facebook", "instagram"]);
  const paisZona = ZONAS_DISPONIBLES.some(x => x.pais === perfil?.pais) ? perfil.pais : "Argentina";
  const zonasPais = ZONAS_DISPONIBLES.find(x => x.pais === paisZona) || {};
  const capitalZona = zonasPais.capital || zonasPais.zonas?.[0]?.[0] || "America/Argentina/Buenos_Aires";
  const [zonaHoraria, setZonaHoraria] = useState(() => capitalZona);
  const [mostrarOtrasZonas, setMostrarOtrasZonas] = useState(false);
  const [contenidos, setContenidos] = useState(crearSemana);
  const crearHistorias = () => [1, 2, 3].map(i => ({ id: `historia-${i}`, tipo: "imagen", dia: "", hora: "", archivos: [], llevaEnlace: false, textoEnlace: "" }));
  const [historias, setHistorias] = useState(crearHistorias);
  const [historiaSeleccionada, setHistoriaSeleccionada] = useState(0);
  const [errorHistoria, setErrorHistoria] = useState("");
  const actualizarHistoria = (indice, cambios) => setHistorias(lista => lista.map((h, i) => i === indice ? { ...h, ...cambios } : h));
  const duplicadoHistoria = () => {
    const vistos = new Map();
    for (let i = 0; i < historias.length; i++) {
      const h = historias[i];
      if (!h.archivos.length || !h.dia || !h.hora) continue;
      const clave = `${h.dia}|${h.hora}`;
      if (vistos.has(clave)) return { primero: vistos.get(clave) + 1, segundo: i + 1, dia: h.dia, hora: h.hora };
      vistos.set(clave, i);
    }
    return null;
  };
  const elegirArchivoHistoria = async (indice, evento) => {
    const archivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!archivo) return;
    const h = historias[indice];
    const esVideo = h.tipo === "reel";
    if (esVideo && archivo.type !== "video/mp4") { setErrorHistoria("La historia en video tiene que ser MP4."); return; }
    if (!esVideo && !["image/jpeg", "image/png", "image/webp"].includes(archivo.type)) { setErrorHistoria("La historia en imagen tiene que ser JPG, PNG o WebP."); return; }
    if (archivo.size > (esVideo ? 100 : 20) * 1024 * 1024) { setErrorHistoria(esVideo ? "El video de historia tiene que pesar hasta 100 MB." : "La imagen de historia tiene que pesar hasta 20 MB."); return; }
    try {
      const medida = await medirProporcionArchivo(archivo, esVideo);
      if (medida.ratio && Math.abs(medida.ratio - 0.5625) / 0.5625 > 0.03) { setErrorHistoria("La historia tiene que ser 9:16. Recortala a esa proporción y volvé a subirla."); return; }
      if (esVideo) {
        const duracion = await new Promise(res => { const url = URL.createObjectURL(archivo); const v = document.createElement("video"); v.preload = "metadata"; v.onloadedmetadata = () => { URL.revokeObjectURL(url); res(v.duration || 0); }; v.onerror = () => { URL.revokeObjectURL(url); res(0); }; v.src = url; });
        if (duracion > 60) { setErrorHistoria(`El video de historia dura ${Math.round(duracion)} segundos. Instagram corta las historias a los 60 segundos.`); return; }
          if (medida.w > 1080 || medida.h > 1920) { setErrorHistoria(`El video de historia es ${medida.w}x${medida.h}. Exportalo en 1080x1920 como máximo y volvé a subirlo.`); return; }
      }
    } catch {}
    setErrorHistoria("");
    actualizarHistoria(indice, { archivos: [archivo] });
  };
  // Correccion semana por defecto: ningun contenido nace en hoy ni en manana bloqueada.
  const corregirDiasBloqueadosPorDefecto = () => {
    setContenidos(lista => {
      const usados = new Set(lista.map(c => c.dia));
      let cambio = false;
      const nueva = lista.map(c => {
        if (!esDiaBloqueado(c.dia)) return c;
        usados.delete(c.dia);
        const orden = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
        const ahora = new Date();
        const arg = partesEnZona(ahora, zonaHoraria || "America/Argentina/Buenos_Aires");
        const hoyArg = new Date(Date.UTC(arg.anio, arg.mes - 1, arg.dia));
        for (let off = 1; off <= 7; off++) {
          const f = new Date(hoyArg); f.setUTCDate(f.getUTCDate() + off);
          const nombre = orden[(f.getUTCDay() + 6) % 7];
          if (!esDiaBloqueado(nombre) && !usados.has(nombre)) {
            usados.add(nombre); cambio = true;
            return { ...c, dia: nombre };
          }
        }
        return c;
      });
      return cambio ? nueva : lista;
    });
  };
  useEffect(() => { corregirDiasBloqueadosPorDefecto(); }, []);
  const [, setTick] = useState(0);
  useEffect(() => { const id = setInterval(() => setTick(v => v + 1), 60000); return () => clearInterval(id); }, []);
  const [seleccionado, setSeleccionado] = useState(0);
  const [redVista, setRedVista] = useState("instagram");
  const [logoVistaPrevia, setLogoVistaPrevia] = useState(() => { try { return localStorage.getItem("logo-emprendimiento") || ""; } catch { return ""; } });
  useEffect(() => {
    const actualizar = () => { try { setLogoVistaPrevia(localStorage.getItem("logo-emprendimiento") || ""); } catch {} };
    window.addEventListener("logo-emprendimiento-cambio", actualizar);
    window.addEventListener("storage", actualizar);
    return () => { window.removeEventListener("logo-emprendimiento-cambio", actualizar); window.removeEventListener("storage", actualizar); };
  }, []);
  const [mediaVista, setMediaVista] = useState(0);
  const [habilitada, setHabilitada] = useState(false);
  const [consultando, setConsultando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [pedidoCreado, setPedidoCreado] = useState("");
  const [subida, setSubida] = useState(null);
  const [infoAnticipacion, setInfoAnticipacion] = useState(false);
  const [errorEditor, setErrorEditor] = useState("");
  const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false);
  const envioEnCurso = useRef(false);
  const controladorSubida = useRef(null);
  const [subidaInterrumpida, setSubidaInterrumpida] = useState(() => {
    try { return sessionStorage.getItem("subida-publicaciones-en-curso") === "1"; } catch { return false; }
  });
  // Evita volver a subir archivos ya confirmados durante un reintento de Semana 2.
  const subidosSemana2 = useRef(new Set());
  useEffect(() => {
    if (modoRenovacion) { setHabilitada(true); setConsultando(false); return; }
    let activo = true;
    fetch("/api/servicios/publicaciones/plan", { cache: "no-store", credentials: "same-origin" })
      .then(r => r.json()).then(r => { if (activo) setHabilitada(r.ok === true && r.pruebasDisponibles === true); })
      .catch(() => { if (activo) setHabilitada(false); })
      .finally(() => { if (activo) setConsultando(false); });
    return () => { activo = false; };
  }, [modoRenovacion]);
  const item = contenidos[seleccionado] || contenidos[0];
  const redPrevia = redes.includes(redVista) ? redVista : (redes[0] || "instagram");
  const nombre = perfil?.emprendimiento?.trim() || "";
  const datosCompletos = Boolean(nombre && perfil?.nombreApellido?.trim() && email && perfil?.whatsapp?.trim());
  const actualizar = cambios => setContenidos(lista => lista.map((c, i) => i === seleccionado ? { ...c, ...cambios } : c));
  const esCarrusel = item.tipo === "carrusel";
  const cantidad = contenidos.length * redes.length;
  const duplicadoDiaHora = () => {
    const vistos = new Map();
    for (let i = 0; i < contenidos.length; i++) {
      const clave = `${contenidos[i].dia}|${contenidos[i].hora}`;
      if (vistos.has(clave)) return { primero: vistos.get(clave) + 1, segundo: i + 1, dia: contenidos[i].dia, hora: contenidos[i].hora };
      vistos.set(clave, i);
    }
    return null;
  };
  const cambiarTipo = tipo => {
    if (tipo === item.tipo) return;
    actualizar({ tipo, formato: tipo === "reel" ? "9:16" : "4:5", archivos: [] });
    setMediaVista(0);
    setErrorEditor("");
  };
  const seleccionarArchivos = async event => {
    const nuevos = Array.from(event.target.files || []);
    event.target.value = "";
    if (!nuevos.length || pedidoCreado || enviando) return;
    setErrorEditor("");
    const esReel = item.tipo === "reel";
    const invalidos = nuevos.some(archivo => archivo.size <= 0 ||
      (esReel
        ? archivo.type !== "video/mp4" || archivo.size > 100 * 1024 * 1024
        : !["image/jpeg", "image/png", "image/webp"].includes(archivo.type) || archivo.size > 20 * 1024 * 1024));
    if (invalidos) {
      setErrorEditor(esReel ? "Seleccioná videos MP4 de hasta 100 MB, hasta 90 segundos, 1080x1920 como máximo." : "Seleccioná imágenes JPG, PNG o WebP de hasta 20 MB.");
      return;
    }
    // Validación de proporción: si una imagen no es del formato elegido, no se sube.
    for (const archivo of nuevos) {
      const { w, h, ratio, duracion } = await medirProporcionArchivo(archivo, esReel);
      if (esReel && duracion > 90) { setErrorEditor(`El video ${archivo.name} dura ${Math.round(duracion)} segundos. Subí una versión de hasta 90 segundos. No se subió ningún archivo.`); return; }
      if (esReel && w && h && (w > 1080 || h > 1920)) { setErrorEditor(`El video ${archivo.name} es ${w}x${h}. Exportalo en 1080x1920 como máximo y volvé a subirlo. No se subió ningún archivo.`); return; }
      const esperado = RATIO_ESPERADO[item.formato] || 0;
      if (w && h && esperado && Math.abs(ratio - esperado) / esperado > 0.03) {
        setErrorEditor(`La imagen ${archivo.name} es ${w}x${h}. Para ${FORMATO_TEXTO[item.formato] || item.formato} recortala a esa proporción y volvé a subirla. No se subió ningún archivo.`);
        return;
      }
    }
    if (esCarrusel) {
      const disponibles = 10 - item.archivos.length;
      if (disponibles <= 0) {
        setErrorEditor("El carrusel admite hasta diez imágenes. Quitá una para agregar otra.");
        return;
      }
      if (nuevos.length > disponibles) setErrorEditor("Solo se agregaron las imágenes permitidas (máximo diez por carrusel).");
      actualizar({ archivos: [...item.archivos, ...nuevos.slice(0, disponibles)] });
    } else {
      if (nuevos.length > 1) setErrorEditor("Para este formato se admite un solo archivo.");
      actualizar({ archivos: nuevos.slice(0, 1) });
    }
    setMediaVista(0);
  };
  const quitarArchivo = indice => {
    if (pedidoCreado || enviando) return;
    actualizar({ archivos: item.archivos.filter((_, i) => i !== indice) });
    setMediaVista(0);
    setErrorEditor("");
  };
  const alternarRed = red => {
    if (pedidoCreado || enviando || modoRenovacion) return;
    setRedes(actual => actual.includes(red)
      ? (actual.length === 1 ? actual : actual.filter(x => x !== red))
      : ["instagram", "facebook"].filter(x => x === red || actual.includes(x)));
  };

  function pedirConfirmacion(evento) {
    evento.preventDefault();
    if (envioEnCurso.current || !habilitada || !datosCompletos) return;
    if (!redes.length) { setErrorEditor("Elegí al menos una red."); return; }
    const errorDias = validarPrimerDia(contenidos, baseSemana, zonaHoraria);
    if (errorDias) { setErrorEditor(errorDias); return; }
    if (contenidos.some(c => c.archivos.length < (c.tipo === "carrusel" ? 2 : 1))) {
      setErrorEditor("Elegí los archivos de los cuatro contenidos. Cada carrusel necesita al menos dos imágenes."); return;
    }
    // Historias opcionales: vacía se salta; si tiene algo, tiene que estar completa.
    const historiaParcial = historiasDeshabilitadas ? undefined : historias.find(h => {
      const tieneAlgo = h.archivos.length > 0 || Boolean(h.dia) || Boolean(h.hora) || h.llevaEnlace || Boolean(h.textoEnlace);
      const completa = h.archivos.length > 0 && Boolean(h.dia) && Boolean(h.hora) && (!h.llevaEnlace || Boolean(h.textoEnlace?.trim()));
      return tieneAlgo && !completa;
    });
    if (historiaParcial) {
      const nHistoria = historias.indexOf(historiaParcial) + 1;
      setErrorEditor(`La historia ${nHistoria} está incompleta: elegí archivo, día y hora${historiaParcial.llevaEnlace ? " y el texto del enlace" : ""}. Si no querés historias esta semana, dejala vacía.`);
      return;
    }
    const dupH = historiasDeshabilitadas ? null : duplicadoHistoria();
    if (dupH) { setErrorEditor(`La historia ${dupH.primero} y la historia ${dupH.segundo} tienen el mismo día y hora (${dupH.dia} a las ${dupH.hora}). Cambiá el día o la hora de una.`); return; }
    const dup = duplicadoDiaHora();
    if (dup) {
      setErrorEditor(`El contenido ${dup.primero} y el contenido ${dup.segundo} tienen el mismo día y hora (${dup.dia} a las ${dup.hora}). Cambiá el día o la hora de uno para que no se publiquen juntos.`);
      return;
    }
    setMostrarConfirmacion(true);
  }
  async function programar(evento) {
    evento.preventDefault();
    setMostrarConfirmacion(false);
    if (envioEnCurso.current || !habilitada || !datosCompletos) return;
    if (!redes.length) { setErrorEditor("Elegí al menos una red."); return; }
    const errorDias = validarPrimerDia(contenidos, baseSemana, zonaHoraria);
    if (errorDias) { setErrorEditor(errorDias); return; }
    // Mínimo 4h de anticipación para el contenido de hoy: da margen para revisar, aprobar y activar.
    // Si no, al activar el horario ya pasó y el contenido salta al mismo día de la semana siguiente.
    {
      const ahora = Date.now();
      const sinMargen = contenidos.find(c => {
        try {
          const fechaDia = fechaParaDia(c.dia, zonaHoraria, baseSemana);
          if (!fechaDia) return false;
          const [hh, mm] = String(c.hora || "00:00").split(":").map(Number);
          const t = new Date(fechaDia); t.setHours(hh || 0, mm || 0, 0, 0);
          return t.getTime() - ahora < 4 * 3600000 && t.getTime() > ahora;
        } catch { return false; }
      });
      if (sinMargen) {
        setErrorEditor("Para hoy elegí un horario con al menos 4 horas de anticipación, así nos da tiempo de revisar y activar tu semana. Si no, elegí mañana.");
        return;
      }
    }
    if (contenidos.some(c => c.archivos.length < (c.tipo === "carrusel" ? 2 : 1))) {
      setErrorEditor("Elegí los archivos de los cuatro contenidos. Cada carrusel necesita al menos dos imágenes."); return;
    }
    // Historias opcionales: vacía se salta; si tiene algo, tiene que estar completa.
    const historiaParcial = historiasDeshabilitadas ? undefined : historias.find(h => {
      const tieneAlgo = h.archivos.length > 0 || Boolean(h.dia) || Boolean(h.hora) || h.llevaEnlace || Boolean(h.textoEnlace);
      const completa = h.archivos.length > 0 && Boolean(h.dia) && Boolean(h.hora) && (!h.llevaEnlace || Boolean(h.textoEnlace?.trim()));
      return tieneAlgo && !completa;
    });
    if (historiaParcial) {
      const nHistoria = historias.indexOf(historiaParcial) + 1;
      setErrorEditor(`La historia ${nHistoria} está incompleta: elegí archivo, día y hora${historiaParcial.llevaEnlace ? " y el texto del enlace" : ""}. Si no querés historias esta semana, dejala vacía.`);
      return;
    }
    envioEnCurso.current = true;
    setEnviando(true);
    setSubidaInterrumpida(false);
    controladorSubida.current = new AbortController();
    const senal = controladorSubida.current.signal;
    try { sessionStorage.setItem("subida-publicaciones-en-curso", "1"); } catch {}
    const avisarSalida = e => { e.preventDefault(); e.returnValue = ""; return ""; };
    window.addEventListener("beforeunload", avisarSalida);
    const cancelarAlSalir = () => controladorSubida.current?.abort();
    window.addEventListener("pagehide", cancelarAlSalir);
    setErrorEditor("");
    setSubida(null);
    let id = pedidoCreado;
    try {
      const publicaciones = contenidos.map(c => ({
        id: c.id, tipo: c.tipo, formato: c.formato, dia: c.dia, hora: c.hora,
        descripcion: c.descripcion, ctaInstagram: c.ctaInstagram, ctaFacebook: c.ctaFacebook,
        urlFacebook: c.urlFacebook, hashtags: c.hashtags,
        archivosSeleccionados: c.archivos.map(a => ({ nombre: a.name, tipo: a.type, tamano: a.size })),
      }));
      if (modoRenovacion) {
        if (!id) {
          const res = await fetch("/api/servicios/publicaciones/renovacion-contenidos/configurar", {
            method: "POST", credentials: "same-origin", cache: "no-store",
            headers: { "Content-Type": "application/json", "X-Comunidad-Panel": "1" },
            body: JSON.stringify({ id: pedidoRenovacion.id, zonaHoraria, publicaciones, historias: historiasDeshabilitadas ? [] : historias.filter(h => h.archivos.length > 0).map(h => ({ id: h.id, tipo: h.tipo, dia: h.dia, hora: h.hora, llevaEnlace: h.llevaEnlace, textoEnlace: h.textoEnlace, archivosSeleccionados: h.archivos.map(a => ({ nombre: a.name, tipo: a.type, tamano: a.size })) })) }),
          });
          const info = await res.json().catch(() => ({}));
          if (!res.ok || info.ok !== true || info.estado !== "en_preparacion") throw new Error(info.error || "No se pudo guardar la semana 2.");
          id = pedidoRenovacion.id;
          setPedidoCreado(id);
        }
        // Tres cargas simultáneas como máximo: reduce las esperas de red/MongoDB
        // sin abrir decenas de conexiones ni saturar un celular.
        const archivos = [...contenidos, ...(historiasDeshabilitadas ? [] : historias.filter(h => h.archivos.length > 0))].flatMap(c => c.archivos.map((archivo, pos) => ({
          contenido: c.id, pos, archivo,
          clave: `${id}:${c.id}:${pos}:${archivo.name}:${archivo.size}:${archivo.lastModified}`,
        })));
        const pendientes = archivos.filter(a => !subidosSemana2.current.has(a.clave));
        let hechos = archivos.length - pendientes.length;
        let siguiente = 0;
        let primerError = null;
        const subirSiguiente = async () => {
          while (!primerError) {
            const a = pendientes[siguiente++];
            if (!a) return;
            try {
              const ruta = `/api/servicios/publicaciones/renovacion-contenidos/medio?id=${encodeURIComponent(id)}&contenido=${encodeURIComponent(a.contenido)}&pos=${a.pos}`;
              const res = await fetch(ruta, {
                method: "POST", credentials: "same-origin", cache: "no-store",
                headers: { "Content-Type": a.archivo.type, "X-Comunidad-Panel": "1" },
                body: a.archivo,
              });
              const info = await res.json().catch(() => ({}));
              if (!res.ok || info.ok !== true || info.contenido !== a.contenido || info.pos !== a.pos) {
                throw new Error(info.error || `No se pudo subir ${a.archivo.name}.`);
              }
              subidosSemana2.current.add(a.clave);
              hechos++;
              setSubida({ archivo: `Subiendo archivos · ${hechos} de ${archivos.length} completos`,
                porcentaje: Math.round(hechos / archivos.length * 100) });
            } catch (error) {
              // Las cargas ya iniciadas terminan; no se lanzan otras si falla una.
              primerError = primerError || error;
            }
          }
        };
        await Promise.all(Array.from({ length: Math.min(2, pendientes.length) }, () => subirSiguiente()));
        if (primerError) throw primerError;
        const res = await fetch("/api/servicios/publicaciones/renovacion-contenidos/enviar", {
          method:"POST",credentials:"same-origin",cache:"no-store",
          headers:{"Content-Type":"application/json","X-Comunidad-Panel":"1"},
          body:JSON.stringify({id}),
        });
        const info = await res.json().catch(() => ({}));
        if (!res.ok || info.ok !== true || info.estado !== "en_revision") throw new Error(info.error || "No se pudo enviar la semana.");
      } else {
        if (!id) {
          const respuesta = await fetch("/api/servicios/publicaciones/prueba", {
            method: "POST", credentials: "same-origin", cache: "no-store",
            headers: { "Content-Type": "application/json", "X-Comunidad-Panel": "1" },
            body: JSON.stringify({ planId: "comunidad-semanal", moneda: "ARS", redes,
              historias: historiasDeshabilitadas ? [] : historias.filter(h => h.archivos.length > 0).map(h => ({ id: h.id, tipo: h.tipo, dia: h.dia, hora: h.hora, llevaEnlace: h.llevaEnlace, textoEnlace: h.textoEnlace, archivosSeleccionados: h.archivos.map(a => ({ nombre: a.name, tipo: a.type, tamano: a.size })) })),
              zonaHoraria, negocio: { nombre, contacto: perfil.nombreApellido, email,
                whatsapp: perfil.whatsapp, url: perfil.web || "", rubro: "", publico: "", tono: "cercano" },
              publicaciones }),
          });
          const datos = await respuesta.json().catch(() => ({}));
          if (!respuesta.ok || !datos.ok || !/^SER-[a-f0-9-]{36}$/i.test(datos.pedidoId || "")) {
            throw new Error(datos.error || "No se pudo registrar la semana gratuita.");
          }
          id = datos.pedidoId;
          setPedidoCreado(id);
        }
        await subirArchivosSemana(id, contenidos, setSubida, senal, historias);
      }
      alFinalizar();
    } catch (error) {
      setSubida(null);
      if (senal.aborted || error?.name === "AbortError") {
        setPedidoCreado("");
        setSubidaInterrumpida(true);
        setErrorEditor("La subida se canceló. Empezá de cero: volvé a elegir los archivos y programá la semana de nuevo.");
      } else {
        setErrorEditor(`${error.message || "No se pudieron subir los archivos."} ${id ? "Podés reintentar sobre el mismo pedido." : "Revisá el panel antes de crear otro pedido."}`);
      }
    } finally {
      window.removeEventListener("beforeunload", avisarSalida);
      window.removeEventListener("pagehide", cancelarAlSalir);
      try { sessionStorage.removeItem("subida-publicaciones-en-curso"); } catch {}
      controladorSubida.current = null;
      envioEnCurso.current = false;
      setEnviando(false);
    }
  }

  async function finalizarEnvioAnterior() {
    if (!modoRenovacion || !pedidoRenovacion?.id || envioEnCurso.current) return;
    envioEnCurso.current = true;
    setEnviando(true);
    setErrorEditor("");
    try {
      // Solo completa una renovación real ya existente: no crea otro pedido,
      // no cambia sus horarios y no vuelve a subir archivos a R2.
      const respuesta = await fetch("/api/servicios/publicaciones/renovacion-contenidos/enviar", {
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { "Content-Type": "application/json", "X-Comunidad-Panel": "1" },
        body: JSON.stringify({ id: pedidoRenovacion.id }),
      });
      const resultado = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok || resultado.ok !== true || resultado.estado !== "en_revision") {
        throw new Error(resultado.error || "No se pudo finalizar el envío anterior. Revisá si faltan archivos.");
      }
      alFinalizar();
    } catch (error) {
      setErrorEditor(error.message || "No se pudo finalizar el envío anterior.");
    } finally {
      envioEnCurso.current = false;
      setEnviando(false);
    }
  }

  const nombreVisible = nombre || "Tu emprendimiento";
  const usuarioVisible = nombreVisible.toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "tu_emprendimiento";
  const ctaVisible = redPrevia === "instagram" ? item.ctaInstagram : item.ctaFacebook;
  const textoVistaPrevia = (
    <div className="px-3 py-3">
      <p className="whitespace-pre-wrap break-words text-sm font-normal leading-5 text-tinta-suave">
        {item.descripcion.trim() || "Acá vas a ver la idea de tu publicación."}
      </p>
      {ctaVisible.trim() && <p className="mt-2 text-sm font-medium text-tinta">{ctaVisible}</p>}
      {redPrevia === "facebook" && item.urlFacebook.trim() &&
        <p className="mt-1 break-all text-sm text-azul underline underline-offset-2">{item.urlFacebook}</p>}
      {item.hashtags.trim() && <p className="mt-2 break-words text-sm text-azul">{item.hashtags}</p>}
    </div>
  );
  const sinEdicion = enviando || (modoRenovacion && ["en_revision", "aprobada", "programada"].includes(pedidoRenovacion?.configuracionEstado));
  const historiasDeshabilitadas = redes.length === 1 && redes[0] === "facebook";
  const TIPOS_EDITOR = {
    reel: { titulo: "Reel", icono: Film },
    carrusel: { titulo: "Carrusel", icono: Images },
    imagen: { titulo: "Imagen", icono: FileImage },
  };

  return <form onSubmit={pedirConfirmacion} className="space-y-4 font-normal">
    <div className={`${CARD} p-4 sm:p-5`}>
      <h2 className="text-sm font-medium">{modoRenovacion ? `Programar nueva semana · Semana ${pedidoRenovacion.numeroSemana || 2}` : "Programá tu primera semana"}</h2>
          <details className="mt-2 rounded-sm border border-naranja bg-naranja-bg px-3 py-2 text-xs leading-5 text-tinta">
            <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-naranja-texto">
              <span>¿Cómo funcionan los días?</span>
              <span className="flex h-5 w-5 items-center justify-center rounded-full border border-naranja text-[11px] font-bold text-naranja">?</span>
            </summary>
            <p className="mt-2">Hoy no se puede publicar. Si enviás antes de las 18:00 (tu hora local), tu semana puede empezar mañana. Si enviás después de las 18:00 (tu hora local), tu semana empieza pasado mañana, para que podamos revisarla y publicarla a tiempo.</p>
          </details>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-xs font-medium">Facebook e Instagram</p>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Redes para la primera semana">
            {["instagram", "facebook"].map(red => {
              const activa = redes.includes(red);
              return <button type="button" key={red} aria-pressed={activa} disabled={sinEdicion || modoRenovacion}
                onClick={() => alternarRed(red)}
                className={`flex min-h-9 items-center justify-center gap-1.5 rounded-sm border px-2 py-1.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${activa ? "border-azul bg-azul-suave text-azul" : "border-borde bg-white text-tinta-suave hover:border-tinta-apagado"}`}>
                <LogoRed red={red} size={19} />{redLabel(red)} {activa && <Check size={13} />}
              </button>;
            })}
          </div>
          <p className="mt-2 text-[11px] text-tinta-apagado">{cantidad} publicaciones · {redes.length} {redes.length === 1 ? "red" : "redes"}</p>
          {modoRenovacion && <p className="mt-1 text-xs leading-5 text-tinta-apagado">Las redes de esta semana son las que elegiste al pagar. Para cambiarlas, elegí otras redes antes de pagar la próxima semana.</p>}
        </div>
        <div>
          <label className="mb-2 block text-xs font-medium" htmlFor="zona-horaria">Zona horaria</label>
          <select id="zona-horaria" aria-label="Zona horaria" className={CAMPO} value={zonaHoraria} disabled={sinEdicion} onChange={e => setZonaHoraria(e.target.value)}>
            {(mostrarOtrasZonas ? (zonasPais.zonas || []) : (zonasPais.zonas || []).filter(([id]) => id === capitalZona)).map(([id, ciudad]) => <option key={id} value={id}>{ciudad}</option>)}
          </select>
          {(zonasPais.zonas || []).length > 1 && <label className="mt-2 flex cursor-pointer items-center gap-2 text-[11px] text-tinta-suave"><input type="checkbox" checked={mostrarOtrasZonas} disabled={sinEdicion} onChange={e => { setMostrarOtrasZonas(e.target.checked); if (!e.target.checked) setZonaHoraria(capitalZona); }} />¿Estás en otra zona?</label>}
        </div>
      </div>
    </div>

    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_350px]">
      <div className="min-w-0 space-y-4">
        <details open className={`${CARD} group`}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-xs font-medium [&::-webkit-details-marker]:hidden">
            Contenidos <ChevronDown size={14} className="transition group-open:rotate-180" />
          </summary>
          <div className="border-t border-borde p-4">
            <p className="mb-3 text-xs text-tinta-apagado">Cada contenido conserva sus propios archivos, formato, textos, día, horario y hashtags.</p>
            <div className="grid grid-cols-4 gap-2" role="group" aria-label="Elegir contenido">
              {contenidos.map((c, i) => {
                const Icono = (TIPOS_EDITOR[c.tipo] || TIPOS_EDITOR.imagen).icono;
                return <button type="button" key={c.id} aria-pressed={seleccionado === i}
                  onClick={() => { setSeleccionado(i); setMediaVista(0); setErrorEditor(""); }}
                  className={`flex items-center justify-center gap-1.5 rounded-sm border px-2 py-2 text-xs font-medium transition ${seleccionado === i ? "border-azul bg-azul-suave text-azul" : "border-borde bg-white text-tinta-suave hover:border-tinta-apagado"}`}>
                  <Icono size={15} /> Contenido {i + 1}
                </button>;
              })}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
            <span className="text-xs font-medium">Tipo de publicación</span>
            <div className="mt-1 grid grid-cols-3 gap-2" role="group" aria-label="Tipo de publicación">
              {["imagen", "carrusel", "reel"].map(t => {
                const Icono = (TIPOS_EDITOR[t] || TIPOS_EDITOR.imagen).icono;
                return <button key={t} type="button" disabled={sinEdicion} aria-pressed={item.tipo === t} onClick={() => cambiarTipo(t)} className={`flex items-center justify-center gap-1.5 rounded-sm border px-2 py-2 text-xs font-medium transition ${item.tipo === t ? "border-azul bg-azul-suave text-azul" : "border-borde bg-white text-tinta-suave hover:border-tinta-apagado"}`}>
                  <Icono size={15} /> {t === "imagen" ? "Imagen" : t === "carrusel" ? "Carrusel" : "Reel"}
                </button>;
              })}
            </div>
          </div>
              <div>
            <span className="text-xs font-medium">Formato</span>
            <div className="mt-1 grid grid-cols-2 gap-2" role="group" aria-label="Formato">
              {(item.tipo === "reel" ? ["9:16"] : ["4:5", "1:1"]).map(x => (
                <button key={x} type="button" disabled={sinEdicion} aria-pressed={item.formato === x} onClick={() => { actualizar({ formato: x }); setErrorEditor(""); }} className={`flex items-center justify-center rounded-sm border px-2 py-2 text-xs font-medium transition ${item.formato === x ? "border-azul bg-azul-suave text-azul" : "border-borde bg-white text-tinta-suave hover:border-tinta-apagado"}`}>
                  {FORMATO_TEXTO[x] || x}
                </button>
              ))}
            </div>
          </div>
              <label className="text-xs font-medium">Día
                <select className={`mt-1 ${CAMPO}`} value={item.dia} disabled={sinEdicion} onChange={e => { const nuevoDia = e.target.value; const disp = horasDisponiblesParaDia(nuevoDia, zonaHoraria, baseSemana); actualizar({ dia: nuevoDia, hora: disp.includes(item.hora) ? item.hora : (disp[0] || item.hora) }); }}>
                  {diasEnOrdenCronologico(zonaHoraria, baseSemana).map(x => <option key={x} value={x} disabled={esDiaBloqueado(x)}>{etiquetaDiaConFecha(x, zonaHoraria, baseSemana)}</option>)}
                </select>
              </label>
              <label className="text-xs font-medium">Horario local
                <select className={`mt-1 ${CAMPO}`} value={item.hora} disabled={sinEdicion} onChange={e => actualizar({ hora: e.target.value })}>
                  {horasDisponiblesParaDia(item.dia, zonaHoraria, baseSemana).map(x => <option key={x} value={x}>{a12h(x)}</option>)}
                </select>
                
              </label>
            </div>
            
            
            
            <div className="mt-4 border-t border-borde pt-4">
              <p className="mb-2 text-xs font-medium">{item.tipo === "reel" ? "Video del reel" : esCarrusel ? "Imágenes del carrusel" : "Imagen de la publicación"}</p>
              <label className={`flex w-full items-center justify-center gap-2 rounded-sm bg-azul px-3 py-3 text-center text-white transition ${sinEdicion ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:bg-azul-oscuro"}`}>
                <CloudUpload size={19} className="shrink-0 text-white" />
                <span className="text-xs font-medium">{item.archivos.length ? "Agregar o cambiar archivos" : "Elegir archivos"}</span>
                <span className="hidden text-xs text-white/80 sm:inline">{item.tipo === "reel" ? "MP4 · Máx. 100 MB · Máx. 90 seg · Máx. 1080x1920" : "JPG, PNG, WebP · 20 MB"}</span>
                <input type="file" className="sr-only" disabled={sinEdicion}
                  accept={item.tipo === "reel" ? "video/mp4,.mp4" : "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"}
                  multiple={esCarrusel} onChange={seleccionarArchivos} />
              </label>
              <p className="mt-2 text-xs text-tinta-apagado">{esCarrusel ? "De 2 a 10 imágenes" : item.tipo === "reel" ? "Un video MP4 de hasta 100 MB, hasta 90 segundos, 1080x1920 como máximo" : "Una imagen"}.</p>
{item.archivos.length > 0 && <div className="mt-2 flex flex-wrap gap-2">
              {item.archivos.map((archivo, indice) => <MiniaturaArchivo key={`${item.id}-${indice}-${archivo.name}-${archivo.size}-${archivo.lastModified}`} archivo={archivo} tipo={item.tipo} sinEdicion={sinEdicion} onQuitar={() => quitarArchivo(indice)} />)}
            </div>}
              {errorEditor && <p className="mt-2 text-xs text-red-700" role="alert">{errorEditor}</p>}
            </div>
          </div>
        </details>

        <details className={`${CARD} group`}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-xs font-medium [&::-webkit-details-marker]:hidden">
            Texto y detalles de la publicación <ChevronDown size={14} className="transition group-open:rotate-180" />
          </summary>
          <div className="grid gap-3 border-t border-borde p-4 sm:grid-cols-2">
            <p className="col-span-full text-xs text-tinta-apagado">Mensaje, llamadas a la acción, enlaces y hashtags.</p>
            <label className="col-span-full text-xs font-medium">Copy o texto de la publicación
              <textarea className={`${CAMPO} mt-1 min-h-24`} placeholder="Escribí el texto de tu publicación" maxLength={1500} disabled={sinEdicion} value={item.descripcion} onChange={e => actualizar({ descripcion: e.target.value })} />
            </label>
            {redes.includes("instagram") && <label className="text-xs font-medium">CTA para Instagram
              <input className={`mt-1 ${CAMPO}`} placeholder="ej: Enlace en nuestra bio" maxLength={100} value={item.ctaInstagram} disabled={sinEdicion} onChange={e => actualizar({ ctaInstagram: e.target.value })} />
            </label>}
            {redes.includes("facebook") && <>
              <label className="text-xs font-medium">CTA para Facebook
                <input className={`mt-1 ${CAMPO}`} placeholder="ej: Visitá nuestra tienda" maxLength={100} value={item.ctaFacebook} disabled={sinEdicion} onChange={e => actualizar({ ctaFacebook: e.target.value })} />
              </label>
              <label className="text-xs font-medium">URL para Facebook
                <input className={`mt-1 ${CAMPO}`} placeholder="ej: minegocio.com.ar" maxLength={500} value={item.urlFacebook} disabled={sinEdicion} onChange={e => actualizar({ urlFacebook: e.target.value })} />
              </label>
            </>}
            <label className="text-xs font-medium">Hashtags
              <input className={`mt-1 ${CAMPO}`} placeholder="#redesenpiloto #minegocio #redes" maxLength={240} value={item.hashtags} disabled={sinEdicion} onChange={e => actualizar({ hashtags: e.target.value })} />
            </label>
          </div>
        </details>
      </div>

      <aside className="min-w-0 lg:sticky lg:top-20" aria-label="Vista previa de la publicación">
        <details open className={`${CARD} group`}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-xs font-medium [&::-webkit-details-marker]:hidden">
            Vista previa <ChevronDown size={14} className="transition group-open:rotate-180" />
          </summary>
          <div className="border-t border-borde p-3 sm:p-4">
            <p className="mb-3 text-xs text-tinta-apagado">Contenido {seleccionado + 1} · Así se verá en cada red</p>
            <div className="mb-3 flex gap-2" role="group" aria-label="Ver publicación por red">
              {["instagram", "facebook"].filter(red => redes.includes(red)).map(red => <button type="button" key={red} aria-pressed={redPrevia === red} onClick={() => setRedVista(red)}
                className={`flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-sm border px-2 py-1 text-xs font-medium ${redPrevia === red ? "border-azul bg-azul-suave text-azul" : "border-borde text-tinta-suave"}`}>
                <LogoRed red={red} size={19} /> {redLabel(red)}
              </button>)}
            </div>
            <div className="overflow-hidden rounded-sm border border-borde bg-white">
              <div className="flex items-center gap-2 px-3 py-3">
                {logoVistaPrevia
                  ? <img src={logoVistaPrevia} alt="Logo del emprendimiento" className="h-7 w-7 shrink-0 rounded-full border border-borde object-cover" />
                  : <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-azul text-xs font-medium text-white">{(nombreVisible || "T").trim().charAt(0).toUpperCase()}</span>}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-tinta">{redPrevia === "instagram" ? usuarioVisible : nombreVisible}</p>
                  <p className="text-[11px] font-normal text-tinta-apagado">{redPrevia === "instagram" ? "Publicación de Instagram" : "Página de Facebook · Público"}</p>
                </div>
                <MoreHorizontal size={19} className="text-tinta-apagado" />
              </div>
              {redPrevia === "facebook" && textoVistaPrevia}
              <div className="bg-crema px-3 py-2">
                <div className={`relative mx-auto border-2 border-dashed border-tinta-apagado overflow-hidden rounded-sm border-2 border-tinta bg-borde ${item.formato === "9:16" ? "w-full max-w-[225px]" : "w-full max-w-[300px]"}`}
                  style={{ aspectRatio: item.formato.replace(":", " / ") }}>
                  <VistaArchivoLocal key={`${item.id}-${(item.archivos[mediaVista] || item.archivos[0])?.name}-${(item.archivos[mediaVista] || item.archivos[0])?.size}-${(item.archivos[mediaVista] || item.archivos[0])?.lastModified}`} archivo={item.archivos[mediaVista] || item.archivos[0]} tipo={item.tipo} />
                  {esCarrusel && item.archivos.length > 1 && <>
                    <button type="button" aria-label="Imagen anterior" onClick={() => setMediaVista(i => (i - 1 + item.archivos.length) % item.archivos.length)}
                      className="absolute left-1.5 top-1/2 -translate-y-1/2 rounded-sm bg-white/90 p-1.5 text-tinta"><ChevronLeft size={16} /></button>
                    <button type="button" aria-label="Imagen siguiente" onClick={() => setMediaVista(i => (i + 1) % item.archivos.length)}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-sm bg-white/90 p-1.5 text-tinta"><ChevronRight size={16} /></button>
                    <span className="absolute right-1.5 top-1.5 rounded-sm bg-black/65 px-2 py-1 text-[10px] text-white">{mediaVista + 1}/{item.archivos.length}</span>
                  </>}
                </div>
              </div>
              {redPrevia === "instagram" ? <div className="flex items-center gap-3 px-3 pt-3 text-tinta" aria-label="Acciones orientativas de Instagram">
                <Heart size={19} /><MessageCircle size={19} /><Send size={19} />
              </div> : <div className="flex items-center justify-around border-b border-borde px-3 py-2 text-xs text-tinta-apagado" aria-label="Acciones orientativas de Facebook">
                <span className="inline-flex items-center gap-1"><ThumbsUp size={15} /> Me gusta</span>
                <span className="inline-flex items-center gap-1"><MessageCircle size={15} /> Comentar</span>
                <span className="inline-flex items-center gap-1"><Send size={15} /> Compartir</span>
              </div>}
              {redPrevia === "instagram" && textoVistaPrevia}
            </div>
            <p className="mt-2 text-xs font-normal leading-4 text-tinta-apagado">Simulación orientativa: la apariencia final puede variar según la red social.</p>
          </div>
        </details>
      </aside>
    </div>

    <details open className={`${CARD} group`}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-xs font-medium [&::-webkit-details-marker]:hidden">
        Historias · 3 por semana (opcional) <ChevronDown size={14} className="transition group-open:rotate-180" />
      </summary>
      <div className="space-y-4 border-t border-borde p-4 text-xs">
<details className="rounded-sm border border-naranja bg-naranja-bg px-3 py-2 text-xs leading-5 text-tinta">
            <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-naranja-texto">
              <span>¿Cómo funcionan las historias?</span>
              <span className="flex h-5 w-5 items-center justify-center rounded-full border border-naranja text-[11px] font-bold text-naranja">?</span>
            </summary>
            <p className="mt-2">Las historias son aparte de los 4 contenidos del feed. Podés usar el mismo día para todas, pero no el mismo día y horario. Podés dejar las 3 vacías: la semana se envía solo con los 4 contenidos del feed.</p>
            <p className="mt-2">Si la historia lleva enlace o sticker, se publica con notificación: te avisamos por email y en el panel a la hora programada para que la publiques a mano desde Instagram. Si no lleva, se publica sola.</p>
          </details>
        {historiasDeshabilitadas ? <div className="flex min-h-[220px] items-center justify-center rounded-sm border border-borde bg-crema px-4 py-8 text-center"><p className="max-w-sm leading-5 text-tinta">Por el momento las historias no están disponibles para Facebook, solo para Instagram. Agregá también Instagram para habilitar esta sección.</p></div> : <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div className="space-y-3">
            <div className="flex gap-2" role="group" aria-label="Elegir historia">
              {historias.map((h, i) => <button key={h.id} type="button" disabled={sinEdicion} onClick={() => setHistoriaSeleccionada(i)} className={`flex-1 rounded-sm border px-2 py-2 text-xs font-medium ${historiaSeleccionada === i ? "border-azul bg-azul-suave text-azul" : "border-borde text-tinta-suave"}`}>Historia {i + 1} {h.archivos.length ? "✓" : ""}</button>)}
            </div>
            {(() => { const h = historias[historiaSeleccionada]; return <div className="space-y-3">
              <div className="flex gap-2">
                <button type="button" disabled={sinEdicion} onClick={() => actualizarHistoria(historiaSeleccionada, { tipo: "imagen", archivos: [] })} className={`flex flex-1 items-center justify-center gap-1.5 rounded-sm border px-2 py-2 ${h.tipo === "imagen" ? "border-azul bg-azul-suave text-azul" : "border-borde"}`}><FileImage size={15} /> Imagen 9:16</button>
                <button type="button" disabled={sinEdicion} onClick={() => actualizarHistoria(historiaSeleccionada, { tipo: "reel", archivos: [] })} className={`flex flex-1 items-center justify-center gap-1.5 rounded-sm border px-2 py-2 ${h.tipo === "reel" ? "border-azul bg-azul-suave text-azul" : "border-borde"}`}><Video size={15} /> Video 9:16</button>
              </div>
              {h.tipo === "reel" && <p className="text-xs text-tinta-apagado">hasta 60 seg · máx. 1080×1920</p>}
              <label className="block cursor-pointer rounded-sm bg-azul px-3 py-3 text-center font-medium text-white transition hover:bg-azul-oscuro">Subir {h.tipo === "reel" ? "video MP4" : "imagen"}<input type="file" accept={h.tipo === "reel" ? "video/mp4" : "image/jpeg,image/png,image/webp"} className="hidden" onChange={e => elegirArchivoHistoria(historiaSeleccionada, e)} disabled={sinEdicion} /></label>
              {h.archivos[0] && <div className="mt-2 flex items-center gap-2">
              <p className="min-w-0 flex-1 truncate text-xs"><span className="min-w-0 flex-1 truncate">{h.archivos[0].name.length > 36 ? h.archivos[0].name.slice(0, 33) + "…" : h.archivos[0].name}</span></p>
              <button type="button" aria-label={`Quitar ${h.archivos[0].name}`} disabled={sinEdicion} onClick={() => actualizarHistoria(historiaSeleccionada, { archivos: [] })} className="shrink-0 rounded-full bg-red-600 p-1.5 text-white disabled:opacity-50"><Trash2 size={12} /></button>
            </div>}
            <div className="mt-3 mb-5 border-t border-borde" />
            <div className="grid grid-cols-2 gap-3">
                <label>Día<select className={CAMPO} value={h.dia} disabled={sinEdicion} onChange={e => actualizarHistoria(historiaSeleccionada, { dia: e.target.value })}>{diasEnOrdenCronologico(zonaHoraria, baseSemana).map(d => <option key={d} value={d}>{etiquetaDiaConFecha(d, zonaHoraria, baseSemana)}</option>)}</select></label>
                <label>Hora<select className={CAMPO} value={h.hora} disabled={sinEdicion} onChange={e => actualizarHistoria(historiaSeleccionada, { hora: e.target.value })}>{HORAS_SEMANA.map(hh => <option key={hh} value={hh}>{a12h(hh)}</option>)}</select></label>
              </div>
              <label className="flex items-center gap-2"><input type="checkbox" className="accent-azul" checked={h.llevaEnlace} disabled={sinEdicion} onChange={e => actualizarHistoria(historiaSeleccionada, { llevaEnlace: e.target.checked })} /> ¿Esta historia lleva enlace o sticker?</label>
              {h.llevaEnlace && <div><input className={CAMPO} value={h.textoEnlace} disabled={sinEdicion} onChange={e => actualizarHistoria(historiaSeleccionada, { textoEnlace: e.target.value })} placeholder="¿Qué sticker o enlace agregás a mano?" /></div>}
            </div>; })()}
            {errorHistoria && <p role="alert" className="text-red-700">{errorHistoria}</p>}
            {duplicadoHistoria() && <p role="alert" className="text-amber-700">La historia {duplicadoHistoria().primero} y la historia {duplicadoHistoria().segundo} tienen el mismo día y hora. Cambiá una.</p>}
          </div>
          <div>
            <p className="mb-2 text-[11px] text-tinta-apagado">Vista previa · Historia {historiaSeleccionada + 1}</p>
            <div className="relative mx-auto aspect-[9/16] w-full max-w-[260px] overflow-hidden rounded-lg bg-black text-white">
              {historias[historiaSeleccionada].archivos[0]
                ? <VistaArchivoLocal key={`${historias[historiaSeleccionada].id}-${historias[historiaSeleccionada].archivos[0]?.name}-${historias[historiaSeleccionada].archivos[0]?.size}-${historias[historiaSeleccionada].archivos[0]?.lastModified}`} archivo={historias[historiaSeleccionada].archivos[0]} tipo={historias[historiaSeleccionada].tipo} />
                : <div className="flex h-full items-center justify-center px-4 text-center text-xs text-white/70">Subí una imagen o video 9:16 para ver tu historia</div>}
              <div className="absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-black/60 to-transparent" />
              <div className="absolute inset-x-0 top-2 flex items-center gap-2 px-3">
                <div className="h-0.5 flex-1 rounded bg-white/40"><div className="h-0.5 w-1/3 rounded bg-white" /></div>
              </div>
              <div className="absolute inset-x-0 top-4 flex items-center gap-2 px-3">
                {logoVistaPrevia ? <img src={logoVistaPrevia} alt="" className="h-7 w-7 rounded-full border border-white/50 object-cover" /> : <span className="flex h-7 w-7 items-center justify-center rounded-full bg-azul text-xs font-medium">{(nombreVisible || "T").trim().charAt(0).toUpperCase()}</span>}
                <span className="truncate text-xs font-medium">{usuarioVisible}</span>
                <span className="text-[11px] text-white/70">Hace 2 hs</span>
                <span className="ml-auto text-base leading-none">···</span>
              </div>
              <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-black/60 to-transparent px-3 pb-3 pt-6">
                <span className="flex-1 rounded-full border border-white/50 px-3 py-2 text-xs text-white/80">Enviar mensaje</span>
                <Heart size={20} /><Send size={20} />
              </div>
              {historias[historiaSeleccionada].llevaEnlace && <span className="absolute left-1/2 top-1/2 flex max-w-[90%] -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-sm bg-white px-2 py-1 text-[11px] font-medium uppercase text-[#0095F6] shadow"><Link2 size={12} className="shrink-0" /><span className="truncate">{historias[historiaSeleccionada].textoEnlace?.trim() ? historias[historiaSeleccionada].textoEnlace : "Acá va tu sticker o enlace"}</span></span>}
            </div>
          </div>
        </div>}
      </div>
    </details>
    <details open className={`${CARD} group`}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-xs font-medium [&::-webkit-details-marker]:hidden">
        Resumen y programación <ChevronDown size={14} className="transition group-open:rotate-180" />
      </summary>
      <div className="space-y-3 border-t border-borde p-4 text-xs">
        <div><p className="font-medium">{cantidad} publicaciones • Hora local</p><p className="mt-0.5 text-tinta-apagado">{redes.map(redLabel).join(" · ")}</p></div>
        {contenidos.map((c, i) => <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-borde pb-2 last:border-0 last:pb-0">
          <p>Contenido {i + 1} · {(TIPOS_EDITOR[c.tipo] || TIPOS_EDITOR.imagen).titulo}</p>
          <p className="text-tinta-apagado">{etiquetaDiaConFecha(c.dia, zonaHoraria, baseSemana)} · {a12h(c.hora)}</p>
        </div>)}
        {!historiasDeshabilitadas && historias.filter(h => h.archivos.length > 0).length > 0 && <div className="pt-1"><p className="font-medium">Historias · {historias.filter(h => h.archivos.length > 0).length} de 3</p>{historias.filter(h => h.archivos.length > 0).map((h, i) => <p key={h.id} className="mt-0.5 text-tinta-apagado">Historia {i + 1} · {h.tipo === "reel" ? "Video" : "Imagen"} 9:16 · {h.dia ? etiquetaDiaConFecha(h.dia, zonaHoraria, baseSemana) : "Sin día"} · {h.hora ? a12h(h.hora) : "Sin hora"} · {h.llevaEnlace ? "Con notificación" : "Automática"}{h.llevaEnlace && h.textoEnlace ? ` · ${h.textoEnlace}` : ""}</p>)}</div>}
        {subidaInterrumpida && <p role="alert" className="rounded-sm bg-amber-50 p-2 text-amber-900">La subida anterior se interrumpió. Empezá de cero: volvé a elegir los archivos de los cuatro contenidos.</p>}
        {(() => { const dup = duplicadoDiaHora(); return dup ? <p role="alert" className="text-amber-700">Ojo: el contenido {dup.primero} y el contenido {dup.segundo} tienen el mismo día y hora ({dup.dia} a las {dup.hora}). Cambiá uno antes de enviar.</p> : null; })()}
        {errorEditor && <p role="alert" className="text-red-700">{errorEditor}</p>}
        {!consultando && !habilitada && <p className="text-tinta-suave">La programación gratuita todavía no está habilitada en el servidor.</p>}
        {!datosCompletos && <p className="text-amber-700">Revisá tus datos personales y el nombre del emprendimiento en el registro.</p>}
        {subida && <p role="status" className="text-tinta-suave">{(subida?.archivo ?? "")} · {(subida?.porcentaje ?? 0)}%</p>}<div className="mt-1 h-2 overflow-hidden rounded-sm bg-borde"><div className="h-full rounded-sm bg-terracota transition-all" style={{ width: `${(subida?.porcentaje ?? 0)}%` }} /></div>
        {!enviando && <button type="submit" className={`${BTN_PRIMARIO} text-[12px]`} disabled={consultando || !habilitada || !datosCompletos || !redes.length}>
          {pedidoCreado ? "Reintentar subida de archivos" : modoRenovacion ? "Programar semana" : "Programar semana"}
        </button>}
        {enviando && <p role="status" className="text-xs leading-5 text-tinta">Por favor, no cierres la pestaña ni cambies de ventana hasta completar el proceso.</p>}
        {modoRenovacion && (pedidoCreado || pedidoRenovacion?.configuracionEstado === "en_preparacion") &&
          <button type="button" className={BTN_SECUNDARIO} disabled={enviando}
            onClick={finalizarEnvioAnterior}>
            Finalizar envío anterior (sin volver a subir)
          </button>}
        {mostrarConfirmacion && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Confirmar subida"
            onClick={e => { if (e.target === e.currentTarget) setMostrarConfirmacion(false); }}>
            <div className="w-full max-w-sm rounded-sm bg-white p-5 shadow-lg">
              <h3 className="text-sm font-medium">¿Confirmás la subida?</h3>
              <p className="mt-2 text-xs leading-5 text-tinta-suave">Una vez enviados, los archivos no se pueden modificar. Si no estás seguro, cancelá y revisalos antes de subirlos.</p>
              <div className="mt-4 flex justify-end gap-2">
                <button type="button" className={BTN_SECUNDARIO} onClick={() => setMostrarConfirmacion(false)}>Cancelar</button>
                <button type="button" className={BTN_PRIMARIO} onClick={programar}>Sí, subir archivos</button>
              </div>
            </div>
          </div>
        )}
        {modoRenovacion && <p className="text-[11px] text-tinta">Si tus archivos ya quedaron cargados, podés finalizar el envío anterior sin seleccionarlos otra vez.</p>}
      </div>
    </details>
  </form>;

}

function RenovacionPaypalReal({pedidoId,seleccion,alActualizar}) {
  const [info,setInfo]=useState(null);
  const [pedidoTransfer,setPedidoTransfer]=useState(null);
  const [ocupado,setOcupado]=useState(false);
  const [error,setError]=useState("");
  const [mensaje,setMensaje]=useState("");
  const API="/api/servicios/publicaciones/renovacion-paypal";
  const consultar=useCallback(async()=>{
    const r=await fetch(`${API}?pedidoId=${encodeURIComponent(pedidoId)}`,{credentials:"same-origin",cache:"no-store"});
    const j=await r.json().catch(()=>null);
    if(!r.ok||j?.ok!==true)throw Error(j?.error||`No se pudo consultar PayPal (HTTP ${r.status}).`);
    setInfo(j);return j;
  },[pedidoId]);
  useEffect(()=>{
  let activo=true;
  fetch(`/api/servicios/publicaciones/renovacion-transferencia?pedidoId=${encodeURIComponent(pedidoId)}`,{credentials:"same-origin",cache:"no-store"})
    .then(r=>r.json().catch(()=>null).then(j=>({r,j})))
    .then(({r,j})=>{
      if(!activo) return;
      if(r.ok&&j?.ok) setPedidoTransfer(j.pedido||null);
      const esBloqueo=j?.pedido&&['en_revision','aprobado','activada'].includes(j.pedido.estado);
      consultar().catch(e=>{if(activo) setError(e.message);});
    })
    .catch(()=>{ if(activo) consultar().catch(e=>{if(activo) setError(e.message);}); });
  return()=>{activo=false;};
},[consultar]);
  const crear=async()=>{
    setOcupado(true);setError("");setMensaje("");
    try {
      const redes=seleccion==="ambas"?["facebook","instagram"]:[seleccion];
      const r=await fetch(`${API}/crear`,{method:"POST",credentials:"same-origin",cache:"no-store",
        headers:{"Content-Type":"application/json","X-Comunidad-Panel":"1"},body:JSON.stringify({pedidoId,redes})});
      const j=await r.json().catch(()=>null);
      if(!r.ok||!j?.ok)throw Error(j?.error||`Error HTTP ${r.status} al preparar PayPal.`);
      if(j.pagado){await consultar();setMensaje("Esta semana ya tiene el pago confirmado.");return;}
      if(typeof j.url!=="string")throw Error("No se recibió la página de PayPal.");
      // PayPal recibe al usuario directamente; no se crean ventanas emergentes.
      window.location.assign(j.url);
    }catch(e){setError(e.message||"PayPal no está disponible.");}
    finally{setOcupado(false);}
  };
  const verificar=async()=>{
    if(!info?.pedido?.id)return;
    setOcupado(true);setError("");setMensaje("");
    try{
      const r=await fetch(`${API}/capturar`,{method:"POST",credentials:"same-origin",cache:"no-store",
        headers:{"Content-Type":"application/json","X-Comunidad-Panel":"1"},
        body:JSON.stringify({pedidoId,semanaId:info.pedido.id})});
      const j=await r.json().catch(()=>null);
      if(!r.ok||!j?.ok)throw Error(j?.error||`PayPal aún no confirmó el pago (HTTP ${r.status}).`);
      setMensaje("Pago confirmado. La activación administrativa de la semana continúa por separado.");
      alActualizar?.(j.pedido||null);await consultar();
    }catch(e){setError(e.message||"No se pudo verificar el pago.");}
    finally{setOcupado(false);}
  };
  const pedido=info?.pedido,precio=seleccion==="ambas"?"7":"5";
  const finalizada=pedido&&(pedido.configuracionEstado==="programada"||pedido.estadoSemana==="finalizada");
  const pendiente=pedido&&!finalizada;
  const otrasRedes=pendiente&&JSON.stringify([...(pedido.redes||[])].sort())!==JSON.stringify((seleccion==="ambas"?["facebook","instagram"]:[seleccion]).sort());
  const bloqueoTransfer=pedidoTransfer&&pedidoTransfer.metodoPago!=='【entity-paypal¦canonical_name=PayPal】'&&pedidoTransfer.configuracionEstado!=='programada'&&pedidoTransfer.estadoSemana!=='finalizada'&&['en_revision','aprobado','activada'].includes(pedidoTransfer.estado);
  return <div className="space-y-3 rounded-sm border border-borde bg-white p-3 text-xs">
    <p className="font-medium text-tinta">PayPal · semana adicional de 7 días</p>
    {info?.entorno==="sandbox"&&<p className="text-amber-700">Entorno de prueba Sandbox: no se cobran fondos reales.</p>
    }
    {info&&!info.habilitada&&<p className="text-amber-700">{info.motivo||"PayPal todavía no está habilitado."}</p>}
    {info!==null&&!pedido&&<div className="rounded-sm bg-crema p-3 text-tinta-suave">
      <p>Estado: {pedidoTransfer?.estado === "en_revision" ? "Revisando comprobante de pago" : bloqueoTransfer ? "Pago realizado por transferencia bancaria" : "Esperando pago"}</p>
      <p className="mt-1">Cuentas: {(seleccion==="ambas"?["face"+"book","insta"+"gram"]:[seleccion]).map(redLabel).join(" · ")}</p>
      <p className="mt-1">Importe: ${seleccion==="ambas"?"7":"5"} USD</p>
    </div>}
      {info?.bloqueada && !bloqueoTransfer && <p className="text-black">{info.bloqueada}</p>}
    {pedido&&!finalizada&&<div className="rounded-sm bg-crema p-3 text-tinta-suave">
      <p>Semana {pedido.numeroSemana} · Estado: {pedido.estado}</p>
      <p className="mt-1">Cuentas: {(pedido.redes||[]).map(redLabel).join(" · ")}</p>
      <p className="mt-1">Importe: ${pedido.redes?.length === 2 ? 7 : 5} USD</p>
      
    </div>}
    {pedido&&finalizada&&<div className="rounded-sm bg-crema p-3 text-tinta-suave">
      <p>Semana {pedido.numeroSemana} completada.</p>
      <p className="mt-1">Estás solicitando la Semana {(pedido.numeroSemana||2)+1}.</p>
      <p className="mt-1">Cuentas: {(seleccion==="ambas"?["facebook","instagram"]:[seleccion]).map(redLabel).join(" · ")}</p>
      <p className="mt-1">Importe: ${seleccion==="ambas"?"7":"5"} USD</p>
    </div>}
    {otrasRedes&&<p className="text-amber-700">La semana pendiente tiene otras redes seleccionadas. Terminá ese pago antes de cambiar las redes.</p>}
    {info!==null&&bloqueoTransfer&&<p className={pedidoTransfer?.estado === "en_revision" ? "text-xs text-tinta-suave" : "text-xs text-black"}>{pedidoTransfer?.estado === "en_revision" ? "Pago pendiente de revisión" : "Pago aprobado · pendiente de activación"}</p>}
    {(info!==null&&(info?.habilitada&&!info.bloqueada))&&!bloqueoTransfer&&(!pendiente||(!pedido?.pagoConfirmado&&!otrasRedes))&&
      <button type="button" disabled={ocupado||info===null} className={BTN_PRIMARIO} onClick={crear}>
        {ocupado?"Preparando PayPal...":pendiente?"Continuar pago pendiente":finalizada?`Solicitar Semana ${(pedido.numeroSemana||2)+1} con PayPal`:"Pagar con PayPal"}
      </button>}
    {info?.habilitada&&pendiente&&!pedido.pagoConfirmado&&<button type="button" disabled={ocupado} className={BTN_SECUNDARIO} onClick={verificar}>
      {ocupado?"Verificando...":"Verificar si el pago se completó"}
    </button>}
    {error&&<p role="alert" className="text-red-700">{error}</p>}
    {mensaje&&<p role="status" className="text-xs text-black">{mensaje}</p>}
  </div>;
}

function RetornoPaypalRenovacion({alActualizar}) {
  const [resultado,setResultado]=useState("");
  const [error,setError]=useState("");
  const ejecutado=useRef(false);
  useEffect(()=>{
    if(ejecutado.current)return;
    const url=new URL(window.location.href),modo=url.searchParams.get("paypal");
    const pedidoId=url.searchParams.get("pedidoId"),semanaId=url.searchParams.get("semanaId");
    if(!["retorno","cancelado"].includes(modo)||!VALIDAR_PEDIDO.test(pedidoId||"")||!/^renovacion-real:SER-[a-f0-9-]{36}(?::(?:[3-9]|[1-9][0-9]{1,2}))?$/i.test(semanaId||""))return;
    ejecutado.current=true;
    // No conservar tokens de PayPal ni identificadores de pago en la barra de direcciones.
    url.searchParams.delete("paypal");url.searchParams.delete("pedidoId");url.searchParams.delete("semanaId");url.searchParams.delete("token");url.searchParams.delete("PayerID");
    window.history.replaceState(window.history.state,"",url.pathname+(url.search||"")+url.hash);
    if(modo==="cancelado"){
      setResultado("Pago cancelado correctamente");
      fetch("/api/servicios/renovacion-paypal/cancelar", {method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({pedidoId})}).catch(()=>{});
      return;
    }
    (async()=>{
      try{
        const r=await fetch("/api/servicios/publicaciones/renovacion-paypal/capturar",{
          method:"POST",credentials:"same-origin",cache:"no-store",headers:{"Content-Type":"application/json","X-Comunidad-Panel":"1"},
          body:JSON.stringify({pedidoId,semanaId})});
        const j=await r.json().catch(()=>null);
        if(!r.ok||!j?.ok)throw Error(j?.error||`No se pudo verificar el pago (HTTP ${r.status}).`);
        alActualizar?.(j.pedido||null);
        setResultado("PayPal confirmó el pago. La semana sigue pendiente de activación y revisión de contenidos.");
      }catch(e){setError(`${e.message} Si el cargo figura en PayPal, no repitas el pago: abrí la opción PayPal y utilizá «Verificar si el pago se completó».`);}
    })();
  },[alActualizar]);
  if(!resultado&&!error)return null;
  if(resultado==="Pago cancelado correctamente") return <div role="status" className="relative mb-4 flex items-center justify-between gap-2 rounded-sm border border-red-300 bg-white px-2 py-1.5"><p className="pr-6 text-xs text-red-700">Pago cancelado correctamente</p><button type="button" aria-label="Cerrar aviso" onClick={() => setResultado("")} className="absolute right-2 top-1.5 text-sm leading-none text-red-700 hover:text-red-900">X</button></div>;
  return <p className={`mb-4 text-sm ${error?"text-red-700":"text-green-800"}`} role="status">{error||resultado}</p>;
}

function RenovacionTransferenciaReal({ pedidoId, seleccion, alActualizar }) {
  const [datosRenovacion, setDatosRenovacion] = useState(null);
  const [archivoRenovacion, setArchivoRenovacion] = useState(null);
  const [ocupadoRenovacion, setOcupadoRenovacion] = useState(false);
  const [creandoRenovacion, setCreandoRenovacion] = useState(false);
  const [errorRenovacion, setErrorRenovacion] = useState("");
  const [mensajeRenovacion, setMensajeRenovacion] = useState("");
  const [avisoRecibido, setAvisoRecibido] = useState(false);
  const crearAutomatico = useRef(false);
  const ultimoAutoCreado = useRef("");
  const API_RENOVACION = "/api/servicios/publicaciones/renovacion-transferencia";
  const consultar = useCallback(async () => {
    const respuesta = await fetch(`${API_RENOVACION}?pedidoId=${encodeURIComponent(pedidoId)}`, {
      credentials: "same-origin", cache: "no-store",
    });
    const tipo = respuesta.headers.get("content-type") || "";
    if (!tipo.includes("application/json")) throw new Error(`No se pudo consultar el cobro (HTTP ${respuesta.status}).`);
    const resultado = await respuesta.json();
    if (!respuesta.ok || !resultado.ok) throw new Error(resultado.error || "No se pudo consultar la renovación.");
    setDatosRenovacion(resultado);
    alActualizar?.(resultado.pedido || null);
    return resultado;
  }, [pedidoId]);
  useEffect(() => {
    let activo = true;
    (async () => {
      try {
        const respuesta = await fetch(`${API_RENOVACION}?pedidoId=${encodeURIComponent(pedidoId)}`, {
          credentials: "same-origin", cache: "no-store",
        });
        const tipo = respuesta.headers.get("content-type") || "";
        if (!tipo.includes("application/json")) throw new Error(`La API devolvió HTML (HTTP ${respuesta.status}).`);
        const resultado = await respuesta.json();
        if (!respuesta.ok || !resultado.ok) throw new Error(resultado.error || "No se pudo consultar el pago.");
        if (activo) setDatosRenovacion(resultado);
      } catch (err) { if (activo) setErrorRenovacion(err.message || "No se pudo consultar el pago."); }
    })();
    return () => { activo = false; };
  }, [pedidoId]);
  const crear = async () => {
    setCreandoRenovacion(true); setErrorRenovacion(""); setMensajeRenovacion("");
    const redes = seleccion === "ambas" ? ["facebook", "instagram"] : [seleccion];
    try {
      const respuesta = await fetch(`${API_RENOVACION}/crear`, {
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { "Content-Type": "application/json", "X-Comunidad-Panel": "1" },
        body: JSON.stringify({ pedidoId, redes }),
      });
      const tipo = respuesta.headers.get("content-type") || "";
      if (!tipo.includes("application/json")) throw new Error(`El servidor devolvió una página (HTTP ${respuesta.status}).`);
      const json = await respuesta.json();
      if (!respuesta.ok || !json.ok) throw new Error(json.error || "No se pudo preparar la renovación.");
      await consultar();
    } catch (err) { setErrorRenovacion(err.message || "No se pudo preparar la renovación."); }
    finally { setCreandoRenovacion(false); }
  };
  const subir = async () => {
    if (!archivoRenovacion || !datosRenovacion?.pedido) return;
    if (!["image/jpeg", "image/png", "application/pdf"].includes(archivoRenovacion.type) ||
        archivoRenovacion.size > 8 * 1024 * 1024 || archivoRenovacion.size < 100) {
      setErrorRenovacion("Seleccioná un comprobante JPG, PNG o PDF de hasta 8 MB."); return;
    }
    setOcupadoRenovacion(true); setErrorRenovacion(""); setMensajeRenovacion("");
    try {
      const respuesta = await fetch(`${API_RENOVACION}/comprobante?pedidoId=${encodeURIComponent(pedidoId)}`, {
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { "Content-Type": archivoRenovacion.type, "X-Comunidad-Panel": "1" },
        body: archivoRenovacion,
      });
      const tipo = respuesta.headers.get("content-type") || "";
      if (!tipo.includes("application/json")) throw new Error(`El servidor devolvió una página (HTTP ${respuesta.status}). Revisá los registros de Cloudflare.`);
      const json = await respuesta.json();
      if (!respuesta.ok || !json.ok) throw new Error(json.error || `No se pudo enviar el comprobante (HTTP ${respuesta.status}).`);
      setArchivoRenovacion(null);
      await consultar();
      setAvisoRecibido(true);
    } catch (err) { setErrorRenovacion(err.message || "No pudimos subir el comprobante."); }
    finally { setOcupadoRenovacion(false); }
  };
  const copiar = async dato => {
    try { await navigator.clipboard.writeText(dato); setMensajeRenovacion("Dato copiado."); }
    catch { setErrorRenovacion("Seleccioná el dato y copialo manualmente."); }
  };
  const pedido = datosRenovacion?.pedido;
  const redesSelVisible = seleccion === "ambas" ? ["facebook", "instagram"] : [seleccion];
  const redesPedidoVisible = (pedido?.redes || []).slice().sort().join(",");
  const redesSelVisibleStr = redesSelVisible.slice().sort().join(",");
  const estaActualizandoRedes = (pedido?.estado === "pendiente_comprobante" || pedido?.estado === "pendiente_paypal") && redesPedidoVisible !== "" && redesPedidoVisible !== redesSelVisibleStr;
  const pedidoVisible = (pedido?.configuracionEstado === "programada" && creandoRenovacion) || estaActualizandoRedes
    ? { estado: "pendiente_comprobante", redes: seleccion === "ambas" ? ["facebook", "instagram"] : [seleccion], importe: seleccion === "ambas" ? 7990 : 5990, configuracionEstado: "en_preparacion" }
    : pedido;
  useEffect(() => {
    if (!datosRenovacion?.habilitada) return;
    const redesSeleccionadas = seleccion === "ambas" ? ["facebook", "instagram"] : [seleccion];
  const redesPedidoStr = (pedido?.redes || []).slice().sort().join(",");
  const redesSelStr = redesSeleccionadas.slice().sort().join(",");
  const hayQueActualizarRedes = pedido?.estado === "pendiente_comprobante" && !pedido?.comprobante && !pedido?.comprobanteUrl && redesPedidoStr !== "" && redesPedidoStr !== redesSelStr;
  const clave = !pedido ? "sin-pedido" : pedido?.configuracionEstado === "programada" ? `programada-${pedido.numeroSemana || 2}` :  pedido?.estado === "pendiente_paypal" ? `huerfano-paypal-${pedido.numeroSemana || 2}-${seleccion}` : hayQueActualizarRedes ? `actualizar-${pedido.numeroSemana || 2}-${seleccion}` : "";
    if (!clave || ultimoAutoCreado.current === clave) return;
    ultimoAutoCreado.current = clave;
    crear();
  }, [datosRenovacion?.habilitada, pedido, seleccion]);
  if(pedido?.metodoPago === 'paypal' && pedido?.configuracionEstado!=='programada' && pedido?.estadoSemana!=='finalizada' && (pedido.pagoConfirmado || ['aprobado', 'activada'].includes(pedido.estado))) return <p className="mt-3 text-xs leading-5 text-black">Pago realizado con PayPal aprobado · pendiente de activación</p>;
  if(pedido?.metodoPago === 'paypal' && pedido?.configuracionEstado!=='programada' && pedido?.estadoSemana!=='finalizada' && pedido.estado === 'en_revision') return <p className="text-xs text-black">La semana actual se solicitó por PayPal. Para continuar el pago, seleccioná PayPal.</p>;
  const estados = {
    pendiente_comprobante: "Esperando comprobante", en_revision: "Comprobante en revisión",
    aprobado: "Pago aprobado", rechazado: "Comprobante rechazado · podés enviar uno nuevo",
  };
  return <div className="space-y-3 rounded-sm border border-borde bg-white p-3 text-xs">
    {avisoRecibido && <div role="dialog" aria-modal="true" aria-label="Comprobante recibido" className="fixed inset-0 z-50 flex items-center justify-center bg-tinta/40 p-4">
      <div className="w-full max-w-md space-y-4 rounded-sm bg-white p-5 text-tinta shadow-xl">
        <p className="text-sm font-medium">Comprobante recibido</p>
        <p className="text-xs leading-6">Recibimos tu comprobante y estamos verificando la transferencia. Cuando aprobemos el pago, te enviaremos un correo de confirmación.</p>
        <p className="text-xs text-tinta-suave">La semana adicional no empieza hasta que su programación sea confirmada.</p>
        <button type="button" className={BTN_PRIMARIO} onClick={() => setAvisoRecibido(false)}>Entendido</button>
      </div>
    </div>}
    <p className="font-medium text-tinta">Transferencia bancaria · semana adicional de 7 días</p>
    {datosRenovacion === null && !datosRenovacion && !errorRenovacion && <p className="text-tinta-apagado">Preparando pedido...</p>}
    {datosRenovacion && !datosRenovacion.habilitada &&
      <p role="status" className="text-amber-700">{datosRenovacion.motivo || "Los pagos reales todavía no están habilitados."}</p>}
    {datosRenovacion?.habilitada && !pedido && <p className="text-tinta-apagado">Preparando pedido...</p>}
    {pedidoVisible?.configuracionEstado === "programada" && datosRenovacion?.habilitada && ultimoAutoCreado.current && !creandoRenovacion && !ocupadoRenovacion &&
      <button type="button" disabled={creandoRenovacion} className={BTN_PRIMARIO} onClick={crear}>
        {creandoRenovacion ? "Preparando renovación..." : `Solicitar Semana ${(pedido.numeroSemana || 2) + 1}`}
      </button>}
    {pedidoVisible && <div className="space-y-3">
      <div className="rounded-sm bg-crema px-3 py-2 text-tinta-suave">
        <p>Estado: {estados[pedidoVisible.estado] || pedidoVisible.estado}</p>
        <p className="mt-1">Cuentas: {(pedidoVisible.redes || []).map(redLabel).join(" · ")}</p>
        <p className="mt-1">Importe: ${pedidoVisible.importe.toLocaleString("es-AR")}</p>
      </div>
      {["pendiente_comprobante", "rechazado", "pendiente_paypal"].includes(pedidoVisible.estado) && datosRenovacion?.habilitada && <>
        <details open className="rounded-sm border border-borde p-3">
          <summary className="cursor-pointer font-medium">Entidad bancaria y datos de pago <ChevronDown size={13} className="ml-1 inline"/>
                <p className="text-xs text-tinta-suave">La semana sigue pendiente de activacion. Todavia no podes subir contenidos.</p></summary>
          <div className="mt-3 space-y-3 border-t border-borde pt-3">
            <CampoInfo etiqueta="Entidad bancaria" valor={datosRenovacion.cuenta?.entidad || "—"}/>
            <CampoInfo etiqueta="Titular" valor={datosRenovacion.cuenta?.titular || "—"}/>
            {[["CBU / CVU", datosRenovacion.cuenta?.cbuCvu], ["Alias", datosRenovacion.cuenta?.alias]].map(([etiqueta, valor]) =>
              <div key={etiqueta} className="flex flex-wrap items-end justify-between gap-2">
                <CampoInfo etiqueta={etiqueta} valor={valor || "—"}/>
                <button type="button" className={BTN_SECUNDARIO} onClick={() => copiar(valor || "")}>Copiar</button>
              </div>)}
          </div>
        </details>
        <label className="block font-medium">Comprobante de transferencia (JPG, PNG o PDF, máximo 8 MB)
          <input type="file" accept="image/jpeg,image/png,application/pdf"
            className="mt-2 block w-full rounded-sm border border-dashed border-borde p-3 text-xs"
            onChange={e => setArchivoRenovacion(e.target.files?.[0] || null)}/>
        </label>
        <button type="button" className={BTN_PRIMARIO} disabled={!archivoRenovacion || ocupadoRenovacion} onClick={subir}>
          {ocupadoRenovacion ? "Enviando comprobante..." : "Enviar comprobante"}
        </button>
      </>}
      {pedidoVisible.estado === "en_revision" && <p className="text-tinta-suave">Estamos verificando el comprobante.</p>}
      {pedidoVisible.estado === "aprobado" && <p className="text-emerald-800">Pago aprobado. La programación de los contenidos de la semana adicional requiere una aprobación independiente; no comienza automáticamente por el pago.</p>}
    </div>}
    {mensajeRenovacion && <p role="status" className="text-emerald-700">{mensajeRenovacion}</p>}
    {errorRenovacion && <p role="alert" className="text-red-700">{errorRenovacion}</p>}
  </div>;
}
function PanelClientePublicaciones() {
  

  const [pasoTutorial, setPasoTutorial] = useState(() => localStorage.getItem("tutorial_paso") || "1");
  const [mostrarTutorial, setMostrarTutorial] = useState(() => { const v = localStorage.getItem("tutorial_paso"); return !v || v === "1"; });
  const cerrarTutorialPaso1 = () => {
    localStorage.setItem("tutorial_paso", "2");
    setPasoTutorial("2");
    setMostrarTutorial(false);
  };
  const cerrarTutorialPaso2 = () => {
    localStorage.setItem("tutorial_paso", "3");
    setPasoTutorial("3");
    setMostrarTutorial(false);
  };
  const [checkModal3, setCheckModal3] = useState(false);
  const [avisoReembolsoCerrado, setAvisoReembolsoCerrado] = useState(() => { try { return localStorage.getItem("aviso-reembolso-cerrado") === "1"; } catch { return false; } });
  const cerrarTutorialPaso3 = () => {
    localStorage.setItem("tutorial_paso", "terminado");
    setPasoTutorial("terminado");
    setMostrarTutorial(false);
  };
  // Paso 2: despues de enviar, el panel hace scroll automatico hacia arriba. Ahi mismo mostrar el modal.
  // No esperar a que Cuentas se vea, porque arriba de todo Cuentas queda abajo del fold.
  useEffect(() => {
    if (pasoTutorial !== "2") return;
    const timer = setInterval(() => {
      const tienePedido = Boolean(document.querySelector('[id^="contenido-"]'));
      const hayPendientes = document.body.innerText.includes("Te quedaron archivos por subir") || document.body.innerText.includes("Completar archivos pendientes");
      if (tienePedido && !hayPendientes) {
        // Esperar un poco a que termine el scroll automatico hacia arriba
        setTimeout(() => setMostrarTutorial(true), 600);
        clearInterval(timer);
        return;
      }
      // Sin limite de intentos: subir los contenidos puede tardar minutos, el polling sigue hasta que aparezca el pedido.
    }, 500);
    return () => clearInterval(timer);
  }, [pasoTutorial]);

  // Paso 3: mientras el modal 3 esta abierto, ocultar check + boton originales de Contenido programado.
  // Solo queda Revocar autorizacion.
  useEffect(() => {
    const auth = document.querySelector('[id^="autorizacion-"]');
    if (!auth) return;
    const checkOriginal = auth.querySelector('input[type="checkbox"]');
    const contCheck = checkOriginal ? (checkOriginal.closest("label") || checkOriginal.parentElement) : null;
    const btnAutorizar = Array.from(auth.querySelectorAll("button")).find(b => (b.textContent || "").includes("Autorizar publicación"));
    const visible = mostrarTutorial && pasoTutorial === "3";
    if (contCheck) contCheck.style.display = visible ? "none" : "";
    if (btnAutorizar) btnAutorizar.style.display = visible ? "none" : "";
    return () => {
      if (contCheck) contCheck.style.display = "";
      if (btnAutorizar) btnAutorizar.style.display = "";
    };
  }, [mostrarTutorial, pasoTutorial]);

  // Paso 3: mostrar ni bien vuelve de conectar cuentas, sin scroll manual ni automatico.
  // Revocar autorizacion queda adentro de Contenido programado.
  // Paso 3: lo muestra el efecto volviendo-de-conectar, que valida las redes elegidas con estado real.

  const [datos, setDatos] = useState(null);
  const [configurando, setConfigurando] = useState(false);
  const [avisoOtraSemana, setAvisoOtraSemana] = useState({});
  const [bannerArchivosCerrado, setBannerArchivosCerrado] = useState(false);
  const [configurandoSemana2, setConfigurandoSemana2] = useState(false);
  const [detallesPanel, setDetallesPanel] = useState({perfil:null,detalles:{},semanasPagadas:{}});
  const intentoVinculacion = useRef(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [cerrando, setCerrando] = useState(false);
  const [instagramPorPedido, setInstagramPorPedido] = useState({});
  const [instagramError, setInstagramError] = useState("");
  const [accionInstagram, setAccionInstagram] = useState("");
  const [accionFacebook, setAccionFacebook] = useState("");
  const [solicitudes, setSolicitudes] = useState({});
  const solicitudesEnCurso = useRef(new Set());
  const [consultandoSolicitud, setConsultandoSolicitud] = useState({});
  const [confirmacionesSolicitud, setConfirmacionesSolicitud] = useState({});
  const [gestionandoSolicitud, setGestionandoSolicitud] = useState("");
  const [erroresSolicitud, setErroresSolicitud] = useState({});
  const [planSemanal, setPlanSemanal] = useState({});
  const [medioSemanal, setMedioSemanal] = useState({});
  const [archivosAbiertos, setArchivosAbiertos] = useState({});
  const [renovacionReal, setRenovacionReal] = useState(null);
  const [logoEmprendimiento, setLogoEmprendimiento] = useState(() => { try { return localStorage.getItem("logo-emprendimiento") || ""; } catch { return ""; } });
  const [errorLogo, setErrorLogo] = useState("");
  const subirLogo = (evento) => {
    const archivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!archivo) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(archivo.type)) { setErrorLogo("Subí un logo JPG, PNG o WebP."); return; }
    if (archivo.size > 2 * 1024 * 1024) { setErrorLogo("El logo tiene que pesar hasta 2 MB."); return; }
    const lector = new FileReader();
    lector.onload = () => { const url = String(lector.result || ""); try { localStorage.setItem("logo-emprendimiento", url); } catch {} setLogoEmprendimiento(url); setErrorLogo(""); try { window.dispatchEvent(new Event("logo-emprendimiento-cambio")); } catch {} };
    lector.readAsDataURL(archivo);
  };
  const quitarLogo = () => { try { localStorage.removeItem("logo-emprendimiento"); } catch {} setLogoEmprendimiento(""); setErrorLogo(""); try { window.dispatchEvent(new Event("logo-emprendimiento-cambio")); } catch {} };

  const cargarPanel = useCallback(async () => {
    setCargando(true);
    setError("");
    try {
      const respuesta = await fetch(API, { credentials: "same-origin", cache: "no-store" });
      const tipoPanel = respuesta.headers.get("content-type") || "";
      if (!tipoPanel.includes("application/json")) {
        throw new Error(`La API del panel devolvió HTML en vez de JSON (HTTP ${respuesta.status}). Revisá la ruta /api/servicios/clientes/panel y el despliegue del Worker.`);
      }
      let json = await respuesta.json();
      // Solo un 401 confirmado por la API indica que hay que iniciar sesión.
      if (respuesta.status === 401) {
        setDatos({ autenticado: false }); setConfigurando(false);
        setDetallesPanel({ perfil: null, detalles: {} });
        setInstagramPorPedido({}); setRenovacionReal(null);
        return;
      }
      if (!respuesta.ok || !json.ok) throw new Error(json.error || `No se pudo consultar el panel (HTTP ${respuesta.status}).`);
      if (!json.autenticado) {
        setDatos(json); setConfigurando(false);
        setDetallesPanel({ perfil: null, detalles: {} });
        setInstagramPorPedido({}); setRenovacionReal(null);
        return;
      }
      // Si el pedido acaba de crearse en este navegador, vincularlo en silencio
      // mediante la clave privada guardada en esta pestaña. El servidor exige
      // sesión verificada y valida el token; nunca confiamos solo en el código.
      if (!intentoVinculacion.current) {
        intentoVinculacion.current = true;
        let pendiente = null;
        try { pendiente = JSON.parse(sessionStorage.getItem(PEDIDO_SESION) || "null"); } catch { /* Sin acceso local */ }
        // Compatibilidad con enlaces anteriores: solo se vinculan tras verificar
        // la sesión y la clave original; nunca se vuelve a mostrar el configurador.
        const fragmento = new URLSearchParams(window.location.hash.slice(1));
        if (VALIDAR_PEDIDO.test(fragmento.get("pedido") || "") && VALIDAR_CLAVE.test(fragmento.get("clave") || "")) {
          pendiente = { id: fragmento.get("pedido"), tokenAcceso: fragmento.get("clave") };
          window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
        }
        if (VALIDAR_PEDIDO.test(pendiente?.id || "") && VALIDAR_CLAVE.test(pendiente?.tokenAcceso || "") &&
            !(json.pedidos || []).some(p => p.pedidoId === pendiente.id)) {
          try {
            const r = await fetch(`${API}/vincular`, {
              method: "POST", credentials: "same-origin", cache: "no-store",
              headers: { "Content-Type": "application/json", "X-Comunidad-Panel": "1" },
              body: JSON.stringify({ pedidoId: pendiente.id, clave: pendiente.tokenAcceso }),
            });
            const info = await r.json().catch(() => ({}));
            if (r.ok && info.ok) {
              const actualizado = await fetch(API, { credentials: "same-origin", cache: "no-store" });
              const nuevo = await actualizado.json().catch(() => null);
              if (actualizado.ok && nuevo?.ok) json = nuevo;
            }
          } catch { /* La falta de red no concede acceso ni expone la clave. */ }
        }
      }
      setDatos(json);
      try {
        const pidReal=json.pedidos?.[0]?.pedidoId;
        if(pidReal){
          const pago=await fetch(`/api/servicios/publicaciones/renovacion-transferencia?pedidoId=${encodeURIComponent(pidReal)}`,
            {credentials:"same-origin",cache:"no-store"});
          const j=await pago.json().catch(()=>null);
          if(pago.ok&&j?.ok)setRenovacionReal(j.pedido||null);
        } else setRenovacionReal(null);
      } catch { /* La consulta adicional no debe bloquear el panel. */ }
      try {
        const detalleRespuesta = await fetch(`${API}/detalles`,{credentials:"same-origin",cache:"no-store"});
        const detalle = await detalleRespuesta.json();
        if (detalleRespuesta.ok && detalle?.ok) { // FASE4_V2_CONEXIONES_DESDE_DETALLES
          const conexiones = Object.fromEntries(
            Object.entries(detalle.detalles || {})
              .filter(([, item]) => item?.cuentas?.instagram)
              .map(([pedidoId, item]) => [pedidoId, item.cuentas.instagram])
          );
          setInstagramPorPedido(conexiones);
          setInstagramError("");
        }
        if (detalleRespuesta.ok && detalle.ok) setDetallesPanel({perfil:detalle.perfil||null,detalles:detalle.detalles||{},semanasPagadas:detalle.semanasPagadas||{}});
      } catch { /* El resumen del panel sigue disponible. */ }
    } catch (e) {
      // No borrar la sesión visual ni los pedidos por un error 503 / de red.
      setError(`${e.message || "No se pudo cargar el panel."} Es un error de consulta, no un cierre de sesión. Los datos visibles pueden estar desactualizados. Probá actualizar la pestaña.`);
    } finally { setCargando(false); }
  }, []);
  useEffect(() => { cargarPanel(); }, [cargarPanel])
;
  // destrabar-cargando: si cargarPanel queda colgado (ej. despues de un reset,
  // con marcas viejas en el celular), a los 12s apaga el Cargando, borra las
  // marcas viejas y deja probar Actualizar.
  useEffect(() => {
    if (!cargando) return;
    const timer = setTimeout(() => {
      try { localStorage.removeItem("volviendo-de-conectar"); localStorage.removeItem("destacar-cuentas"); } catch {}
      setCargando(false);
      setError("El panel tardó demasiado en cargar. Probá «Actualizar».");
    }, 12000);
    

  return () => clearTimeout(timer);
  }, [cargando]);

  // Tutorial paso 2: eliminado scroll automatico a Cuentas y borde azul / animacion.
  // Cuentas se abre con scroll manual del usuario y ahi aparece el modal Paso 2/3.
  const intentoAutorizacion = useRef("");
  useEffect(() => {
    let marca = null;
    try { marca = localStorage.getItem("volviendo-de-conectar"); } catch {}
    if (!marca) return;
    const pedido = (datos?.pedidos || []).find(x => x.pedidoId === marca);
    if (!pedido) return;
    const redesPedido = Array.isArray(pedido.redes) ? pedido.redes : [];
    if (!redesPedido.length) return;
    const detalle = detallesPanel.detalles?.[marca];
    const igConn = detalle?.cuentas?.instagram || instagramPorPedido[marca];
    const fbConn = detalle?.cuentas?.facebook || pedido.facebook;
    const todas = redesPedido.every(red => red === "facebook" ? Boolean(fbConn) : Boolean(igConn));
    if (!todas) return;
    let intentos = 0;
    let timer = null;
    const intentar = () => {
      intentos++;
      const detailsEl = document.getElementById(`contenido-${marca}`);
      // Sin abrir Contenido programado ni hacer scroll: modal 3 en el mismo lugar.
      if (!solicitudes[marca] && !erroresSolicitud[marca]) consultarSolicitud(marca);
      const authEl = document.getElementById(`autorizacion-${marca}`);
      const destino = authEl || detailsEl;
      if (destino) {
        const sol = solicitudes[marca];
        if (!sol && !erroresSolicitud[marca]) {
          if (intentos < 20) timer = setTimeout(intentar, 800);
          return;
        }
        try { localStorage.removeItem("volviendo-de-conectar"); } catch {}
        if (sol?.vigente && !sol?.requiereNuevaConfirmacion) return;
        try { localStorage.setItem("tutorial_paso", "3"); } catch {}
        setCheckModal3(false);
        setPasoTutorial("3");
        setMostrarTutorial(true);
        return;
      }
      if (intentos < 20) timer = setTimeout(intentar, 800);
    };
    timer = setTimeout(intentar, 600);
    return () => { if (timer) clearTimeout(timer); };
  }, [datos, detallesPanel, solicitudes, erroresSolicitud]);

  const cargarRenovacionReal = useCallback(async pedidoId => {
    const r = await fetch(`/api/servicios/publicaciones/renovacion-transferencia?pedidoId=${encodeURIComponent(pedidoId)}`,
      {credentials:"same-origin",cache:"no-store"});
    const j = await r.json().catch(() => ({}));
    if(!r.ok || j.ok!==true)throw new Error(j.error||"No se pudo consultar la renovación.");
    setRenovacionReal(j.pedido || null);
    return j.pedido || null;
  },[]);
  useEffect(() => {
    if(window.location.hash==="#programar-semana-2" && renovacionReal?.estado==="activada" &&
       !["en_revision","aprobada","programada"].includes(renovacionReal.configuracionEstado)){
      setConfigurandoSemana2(true);
      requestAnimationFrame(()=>document.getElementById("programar-semana-2")?.scrollIntoView({behavior:"smooth",block:"center"}));
    }
  },[renovacionReal?.estado,renovacionReal?.configuracionEstado]);

  // FASE6_AUTORIZACION_DEMANDA_20261024: la verificación profunda de archivos,
  // conexiones y consentimiento se ejecuta solo cuando se abre el contenido.
  // La confirmación POST mantiene todas las verificaciones en el servidor.
  const consultarSolicitud = useCallback(async pedidoId => {
    if (solicitudesEnCurso.current.has(pedidoId)) return;
    solicitudesEnCurso.current.add(pedidoId);
    setConsultandoSolicitud(prev => ({ ...prev, [pedidoId]: true }));
    setErroresSolicitud(prev => ({ ...prev, [pedidoId]: "" }));
    try {
      const respuesta = await fetch(`/api/servicios/publicaciones/solicitud/estado?pedidoId=${encodeURIComponent(pedidoId)}`,
        { credentials: "same-origin", cache: "no-store" });
      const tipo = respuesta.headers.get("content-type") || "";
      if (!tipo.includes("application/json")) {
        throw new Error(`No se pudo comprobar la autorización (HTTP ${respuesta.status}). Probá nuevamente.`);
      }
      const info = await respuesta.json();
      if (!respuesta.ok || info.ok !== true) throw new Error(info.error || "No se pudo comprobar la autorización.");
      setSolicitudes(prev => ({ ...prev, [pedidoId]: info }));
    } catch (e) {
      setErroresSolicitud(prev => ({ ...prev, [pedidoId]: e?.message || "No se pudo comprobar la autorización." }));
    } finally {
      solicitudesEnCurso.current.delete(pedidoId);
      setConsultandoSolicitud(prev => ({ ...prev, [pedidoId]: false }));
    }
  }, []);
  // PRECARGA_SOLICITUD_PRUEBA: cargar la autorizacion al entrar, no solo al abrir Contenido programado.
  // Va DESPUES de consultarSolicitud, si va antes rompe con Cannot access before initialization.
  useEffect(() => {
    const lista = datos?.pedidos || [];
    lista.forEach((ped) => {
      if (ped.modalidad === "prueba_gratuita" && ped.estadoServicio === "sin_activar" && !solicitudes[ped.pedidoId] && !erroresSolicitud[ped.pedidoId]) {
        consultarSolicitud(ped.pedidoId);
      }
    });
  }, [datos?.pedidos, consultarSolicitud]);

  const registrarSolicitud = async pedidoId => {
    const s = solicitudes[pedidoId];
    // FIX: no exigir listaParaSolicitud acá, el servidor valida en /confirmar. Si lo exigimos, el check nunca se puede pulsar.
    if (!s?.revision || !confirmacionesSolicitud[pedidoId]) return;
    setGestionandoSolicitud(pedidoId);
    setErroresSolicitud(actual => ({ ...actual, [pedidoId]: "" }));
    try {
      const respuesta = await fetch("/api/servicios/publicaciones/solicitud/confirmar", {
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { "Content-Type": "application/json", "X-Comunidad-Panel": "1" },
        body: JSON.stringify({ pedidoId, revision: s.revision, aceptoProgramacion: true }),
      });
      const resultado = await respuesta.json();
      if (!respuesta.ok || resultado.ok !== true || !resultado.confirmada || !resultado.vigente ||
          resultado.publicacionHabilitada !== false) throw new Error(resultado.error || "No se pudo registrar la solicitud.");
      setSolicitudes(actual => ({ ...actual, [pedidoId]: resultado }));
      setConfirmacionesSolicitud(actual => ({ ...actual, [pedidoId]: false }));
      setMensaje("La solicitud quedó confirmada. Podés consultar su estado desde este panel.");
    } catch (e) {
      setErroresSolicitud(actual => ({ ...actual, [pedidoId]: e.message || "No se pudo confirmar." }));
    } finally { setGestionandoSolicitud(""); }
  };
  const revocarSolicitud = async pedidoId => {
    if (!window.confirm("¿Revocar la autorización de programación? Los contenidos se conservarán.")) return;
    setGestionandoSolicitud(pedidoId);
    setErroresSolicitud(actual => ({ ...actual, [pedidoId]: "" }));
    try {
      const respuesta = await fetch("/api/servicios/publicaciones/solicitud/revocar", {
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { "Content-Type": "application/json", "X-Comunidad-Panel": "1" },
        body: JSON.stringify({ pedidoId, confirmarRevocacion: true }),
      });
      const resultado = await respuesta.json();
      if (!respuesta.ok || resultado.ok !== true) throw new Error(resultado.error || "No se pudo revocar la autorización.");
      setSolicitudes(actual => ({ ...actual, [pedidoId]: { ...actual[pedidoId], confirmada: false,
        vigente: false, requiereNuevaConfirmacion: false, estado: "sin_solicitud" } }));
      setConfirmacionesSolicitud(actual => ({ ...actual, [pedidoId]: false }));
      setMensaje("Autorización revocada. Tus archivos siguen guardados.");
    } catch (e) {
      setErroresSolicitud(actual => ({ ...actual, [pedidoId]: e.message || "No se pudo revocar." }));
    } finally { setGestionandoSolicitud(""); }
  };

  // Mientras falten archivos por subir, no se puede conectar cuentas.
// Primero se completa la subida, despues se conecta, despues se autoriza.
    const estaAprobadoOActivado = (p) => {
    if (!p) return false;
    const vals = [p.estado, p.estadoContenidos, p.estado_contenidos, p.etapa, p.status, p.estadoPedido, p.estado_pedido];
    for (const v of vals) {
      const e = String(v || "").toLowerCase();
      if (e === "aprobado" || e === "aprobado_tecnica" || e === "aprobado-tecnicamente" || e === "aprobada" || e === "activado" || e === "activa" || e === "activo" || e === "en_curso" || e === "publicando" || e === "programado") return true;
    }
    if (p.aprobado === true || p.activado === true || p.semanaActivada === true) return true;
    return false;
  };
const tieneSubidaPendiente = (p) => {
    if (!p) return false;
    const e = String(p.estadoContenidos || p.estado_contenidos || p.estado || "").toLowerCase();
    if (e === "pendiente_carga" || e === "pendiente-carga" || e === "en_preparacion" || e === "en-preparacion" || e === "carga_en_preparacion") return true;
    if (typeof p.archivosPendientes === "number" && p.archivosPendientes > 0) return true;
    if (typeof p.faltanArchivos === "number" && p.faltanArchivos > 0) return true;
    return false;
  };
const conectarFacebook = async pedidoId => {
    setAccionFacebook(pedidoId); setError("");
    try {
      const respuesta = await fetch("/api/servicios/meta/pedidos/iniciar", {
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pedidoId }),
      });
      const info = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok || !info.ok || !info.authorizationUrl) throw new Error(info.error || "No se pudo iniciar Facebook.");
      const url = new URL(info.authorizationUrl);
      if (url.protocol !== "https:" || url.hostname !== "www.facebook.com") throw new Error("La autorización no es válida.");
      try { localStorage.setItem("volviendo-de-conectar", pedidoId); } catch {} window.location.assign(url.toString());
    } catch (e) { setError(e.message || "No se pudo conectar Facebook."); setAccionFacebook(""); }
  };
  const desconectarFacebook = async pedidoId => {
    if (!window.confirm("¿Desconectar Facebook de este pedido? Instagram seguirá conectado.")) return;
    setAccionFacebook(pedidoId); setError("");
    try {
      const r = await fetch(`${API}/detalles/desconectar-facebook`,{
        method:"POST", credentials:"same-origin",headers:{"Content-Type":"application/json","X-Comunidad-Panel":"1"},
        body:JSON.stringify({pedidoId}),
      });
      const info=await r.json();
      if (!r.ok || !info.ok) throw new Error(info.error||"No se pudo desconectar Facebook.");
      setMensaje("Facebook quedó desconectado. Instagram no se modificó.");
      await cargarPanel();
    } catch(e) {setError(e.message||"No se pudo desconectar Facebook.");}
    finally {setAccionFacebook("");}
  };
  const conectarInstagram = async pedidoId => {
    setAccionInstagram(pedidoId); setError("");
    try {
      const respuesta = await fetch(`${API_INSTAGRAM}/iniciar`, {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pedidoId }),
      });
      const info = await respuesta.json();
      if (!respuesta.ok || !info.ok || !info.authorizationUrl) throw new Error(info.error || "No se pudo iniciar Instagram.");
      const url = new URL(info.authorizationUrl);
      if (url.protocol !== "https:" || url.hostname !== "www.facebook.com") throw new Error("La autorización no es válida.");
      try { localStorage.setItem("volviendo-de-conectar", pedidoId); } catch {} window.location.assign(url.toString());
    } catch (e) { setError(e.message || "No se pudo conectar Instagram."); setAccionInstagram(""); }
  };
  const desconectarInstagram = async pedidoId => {
    if (!window.confirm("¿Desconectar Instagram? La conexión de Facebook se conservará.")) return;
    setAccionInstagram(pedidoId); setError("");
    try {
      const respuesta = await fetch(`${API_INSTAGRAM}/desconectar`, {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pedidoId }),
      });
      const info = await respuesta.json();
      if (!respuesta.ok || !info.ok) throw new Error(info.error || "No se pudo desconectar Instagram.");
      setInstagramPorPedido(actual => { const copia = { ...actual }; delete copia[pedidoId]; return copia; });
      // FASE5_CPU_IG_20261024: actualizar también la copia del estado en /panel/detalles.
      // Era la fuente prioritaria del botón y quedaba desactualizada hasta refrescar.
      setDetallesPanel(actual => {
        const item = actual.detalles?.[pedidoId];
        if (!item) return actual;
        return { ...actual, detalles: {
          ...actual.detalles,
          [pedidoId]: { ...item, cuentas: { ...(item.cuentas || {}), instagram: null } },
        } };
      });
      setMensaje("Instagram quedó desconectado de este pedido.");
    } catch (e) { setError(e.message || "No se pudo desconectar Instagram."); }
    finally { setAccionInstagram(""); }
  };
  const salir = async () => {
    setCerrando(true); setError("");
    try {
      const respuesta = await fetch("/api/servicios/clientes/acceso/salir", {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: "{}",
      });
      if (!respuesta.ok) throw new Error("No se pudo cerrar la sesión.");
      window.location.assign(BASE);
    } catch (e) { setError(e.message || "No se pudo cerrar la sesión."); setCerrando(false); }
  };

function fechaLocal(valor, zonaHoraria) {
  if (!valor) return "Por confirmar";
  const d = new Date(valor);
  if (!Number.isFinite(d.getTime())) return "Por confirmar";
  try { return new Intl.DateTimeFormat("es-AR", {
    day:"numeric", month:"short", hour:"2-digit", minute:"2-digit", hour12: false,
    ...(zonaHoraria ? { timeZone:zonaHoraria } : {}),
  }).format(d) + " hs"; }
  catch { return new Intl.DateTimeFormat("es-AR", {day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",hour12:false}).format(d) + " hs"; }
}
function enlacePublicado(contenido, red) {
  // Cada red utiliza exclusivamente su enlace confirmado: un enlace general
  // puede corresponder a Instagram y no debe mostrarse como Facebook.
  const valor = contenido?.urlsPublicadas?.[red] || contenido?.enlaces?.[red] || contenido?.[`${red}UrlPublicada`];
  if (typeof valor !== "string") return "";
  try {
    const u = new URL(valor);
    const dominios = red === "instagram"
      ? ["instagram.com", "www.instagram.com"]
      : ["facebook.com", "www.facebook.com", "m.facebook.com"];
    return u.protocol === "https:" && dominios.includes(u.hostname) ? u.toString() : "";
  } catch { return ""; }
}
function urlWebSegura(valor) {
  if (typeof valor !== "string" || !valor.trim()) return "";
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(valor) ? valor : `https://${valor}`);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password ? url.toString() : "";
  } catch { return ""; }
}
function horaLocalEn12Horas(hora) {
  const partes = /^(\d{2}):([0-5]\d)$/.exec(hora || "");
  if (!partes) return "Hora por confirmar";
  return `${partes[1]}:${partes[2]} hs`; // 24 horas
}
function nombreTipo(tipo) { return tipo === "reel" ? "Reel" : tipo === "carrusel" ? "Carrusel" : "Imagen"; }
function fechaContenido(c, zona) {
  const definitiva = c.fechaHoraDefinitiva || c.fechaProgramada || c.programadoPara;
  if (definitiva && Number.isFinite(Date.parse(definitiva))) {
    try {
      return new Intl.DateTimeFormat("es-AR", {
        weekday: "long", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false,
        ...(zona ? { timeZone: zona } : {}),
      }).format(new Date(definitiva)) + " hs";
    } catch { /* Mantener el horario elegido aunque la zona sea inválida. */ }
  }
  // El cliente ya eligió un día y una hora. No inventar un número de día
  // hasta que Administración confirme la fecha concreta.
  if (c.diaPreferido && c.horaLocalPreferida) {
    return `${c.diaPreferido} · ${a12h(c.horaLocalPreferida)}`;
  }
  return "Horario pendiente";
}
function tieneEstadoActivo(p) {return ["activo","activado","en_curso"].includes(p.estadoServicio) || ["activa","en_curso"].includes(p.prueba?.estado);}
function infoPersonal(datos, pedido) {
  const perfil = datos?.perfil || datos?.usuario || datos?.cliente || {};
  const cliente = pedido?.cliente || {};
  return {
    nombre: perfil.nombreApellido || perfil.nombreCompleto || perfil.nombre || cliente.nombreApellido || cliente.nombre || "Pendiente de registrar",
    emprendimiento: perfil.emprendimiento || perfil.nombreEmprendimiento || (typeof pedido?.negocio === "string" ? pedido.negocio : pedido?.negocio?.nombre) || "Pendiente de registrar",
    whatsapp: perfil.whatsapp || perfil.telefono || cliente.whatsapp || pedido?.whatsapp || "Pendiente de registrar",
    pais: perfil.pais || "No informado",
    web: perfil.web || "",
  };
}
  const pedidos = Array.isArray(datos?.pedidos) ? datos.pedidos : [];
  const pedidoConPendientes = pedidos.find(x => ["pendiente_carga", "en_preparacion", "correccion_solicitada", "en_revision", "pendiente_revision", "pendiente_aprobacion", "en_preparacion_archivos"].includes(x.estadoContenidos) && (!solicitudes[x.pedidoId] || (solicitudes[x.pedidoId]?.motivos || []).some(m => String(m).includes("Continuá con la carga"))));
  const pedidoPrincipal = pedidos[0];
  useEffect(() => {
    pedidos.forEach(ped => {
      if (["pendiente_carga", "en_preparacion", "correccion_solicitada", "en_revision", "pendiente_revision", "pendiente_aprobacion"].includes(ped.estadoContenidos) && !solicitudes[ped.pedidoId] && !erroresSolicitud[ped.pedidoId]) consultarSolicitud(ped.pedidoId);
    });
  }, [pedidos]);
  const personal = infoPersonal({...datos,perfil:detallesPanel.perfil||datos?.perfil||datos?.usuario?.perfil}, pedidoPrincipal);
  return <main className="min-h-[76vh] bg-crema px-3 py-7 text-tinta sm:px-6 sm:py-9" style={{fontFamily: "Inter, system-ui, sans-serif",fontWeight:400}}>
    <RetornoPaypalRenovacion alActualizar={setRenovacionReal}/>
    <style>{`@keyframes pulso-autorizacion { 0%,100% { box-shadow: 0 0 0 1px #4A7BD6; } 50% { box-shadow: 0 0 0 3px rgba(37,99,235,0.45); } } .destacar-autorizacion { border: 1px solid #4A7BD6 !important; border-radius: 4px; animation: pulso-autorizacion 5s ease-in-out; }`}</style><div className="mx-auto max-w-5xl space-y-5">
      {mostrarTutorial && pasoTutorial === "1" && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-lg bg-white p-4 shadow-xl">
            <div className="flex items-start justify-between">
              <span className="text-xs font-medium text-slate-500">Paso 1/3</span>
              <button onClick={cerrarTutorialPaso1} aria-label="Cerrar tutorial" className="text-lg leading-none text-slate-500 hover:text-slate-800">×</button>
            </div>
            <h3 className="mt-1.5 text-base font-semibold">Programá tu primer semana</h3>
            <p className="mt-1.5 text-sm text-slate-600">Comenzá por preparar el contenido que querés programar</p>
            <div className="mt-3 flex justify-center rounded-lg border border-slate-200 bg-slate-50 p-3">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-azul px-3 py-1.5 text-xs font-medium text-white">
                Programá tu primera semana
                <span>⌄</span>
              </span>
            </div>
            <div className="mt-3 flex justify-center"><button onClick={cerrarTutorialPaso1} className="inline-flex rounded-md bg-azul px-5 py-2 text-sm font-medium text-white hover:bg-azul-oscuro">Listo</button></div>
          </div>
        </div>
      )}
      {mostrarTutorial && pasoTutorial === "2" && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-lg bg-white p-4 shadow-xl">
            <div className="flex items-start justify-between">
              <span className="text-xs font-medium text-slate-500">Paso 2/3</span>
              <button onClick={cerrarTutorialPaso2} aria-label="Cerrar tutorial" className="text-lg leading-none text-slate-500 hover:text-slate-800">×</button>
            </div>
            <h3 className="mt-1.5 text-base font-semibold">Cuentas</h3>
            <p className="mt-1.5 text-sm text-slate-600">Conectá tus cuentas para publicar automáticamente</p>
            <div className="mt-3 rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-fintech">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-base font-medium text-slate-900">
                  <span className="text-hoja"><Globe size={18}/></span>
                  Cuentas
                </span>
                <span className="text-slate-700">⌄</span>
              </div>
            </div>
            <div className="mt-3 flex justify-center"><button onClick={cerrarTutorialPaso2} className="inline-flex rounded-md bg-azul px-5 py-2 text-sm font-medium text-white hover:bg-azul-oscuro">Listo</button></div>
          </div>
        </div>
      )}
      {mostrarTutorial && pasoTutorial === "3" && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-lg bg-white p-4 shadow-xl">
            <div className="flex items-start justify-between">
              <span className="text-xs font-medium text-slate-500">Paso 3/3</span>
              <button onClick={cerrarTutorialPaso3} aria-label="Cerrar tutorial" className="text-lg leading-none text-slate-500 hover:text-slate-800">×</button>
            </div>
            <h3 className="mt-1.5 text-base font-semibold">Autorizar y programar</h3>
            <p className="mt-1.5 text-sm text-slate-600">Finalizá el proceso para autorizar y programar</p>
            <label className="mt-3 flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
              <input
                type="checkbox"
                checked={checkModal3}
                className="mt-0.5 h-4 w-4 shrink-0 accent-azul"
                onChange={(e) => {
                  setCheckModal3(e.target.checked);
                  const real = document.querySelector('[id^="autorizacion-"] input[type="checkbox"]');
                  if (real && real.checked !== e.target.checked) real.click();
                }}
              />
              <span className="text-xs leading-5 text-slate-700">Autorizo la programación y publicación de contenido en las cuentas conectadas.</span>
            </label>
            {checkModal3 && (
              <div className="mt-3 flex justify-center">
                <button
                  className="inline-flex items-center gap-1.5 rounded-md bg-azul px-5 py-2 text-sm font-medium text-white hover:bg-azul-oscuro"
                  onClick={() => {
                    const btn = Array.from(document.querySelectorAll('[id^="autorizacion-"] button')).find(b => (b.textContent || "").includes("Autorizar publicación"));
                    if (btn) btn.click();
                    cerrarTutorialPaso3();
                  }}
                >
                  Autorizar publicación
                </button>
              </div>
            )}
          </div>
        </div>
      )}



      {pedidoConPendientes && solicitudes[pedidoConPendientes.pedidoId] && !bannerArchivosCerrado && <div role="status" className="relative flex flex-wrap items-center justify-between gap-2 rounded-sm border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
        <p className="pr-6 font-medium">Te quedaron archivos por subir. Podés continuar donde quedaste.</p>
        <div className="flex items-center gap-2">
          <button type="button" className="rounded-sm border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-medium text-amber-900" onClick={() => {
            const pid = pedidoConPendientes.pedidoId;
            const contenidoEl = document.getElementById(`contenido-${pid}`);
            if (contenidoEl && !contenidoEl.open) contenidoEl.open = true;
            setArchivosAbiertos(v => ({ ...v, [pid]: true }));
            const el = document.getElementById(`archivos-${pid}`);
            if (el) {
              if (!el.open) el.open = true;
              setTimeout(() => {
                el.scrollIntoView({ behavior: "smooth", block: "center" });
                el.classList.add("destacar-autorizacion");
                setTimeout(() => el.classList.remove("destacar-autorizacion"), 5000);
              }, 150);
            }
          }}>Continuar subiendo</button>
          <button type="button" aria-label="Cerrar aviso" className="absolute right-2 top-2 rounded-sm px-2 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100" onClick={() => setBannerArchivosCerrado(true)}>X</button>
        </div>
      </div>}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-medium text-tinta sm:text-2xl">Bienvenido a tu panel privado</h1>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-tinta">Aca podes revisar tu email registrado, las cuentas conectadas, tu plan actual, el contenido detallado y programado, y configurar una nueva semana.</p>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
  {datos?.autenticado === false ? <Link to={`${BASE}?acceso=ingreso`} className={BTN_PRIMARIO}>Iniciar sesión <ArrowRight size={13}/></Link>
  : <button type="button" disabled={cerrando} onClick={salir} className={BTN_SECUNDARIO}><LogOut size={13}/> Salir</button>}
        </div>
      </header>

      {cargando && <p className="text-xs text-tinta-apagado">Cargando tu panel...</p>}
      {error && <div role="alert" className="rounded-sm border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">{error}</div>}
      {mensaje && (mensaje.includes("La solicitud quedó confirmada") ? (
        <div role="status" className="relative flex items-center justify-between gap-2 rounded-sm border border-green-500 bg-white px-3 py-1.5">
          <p className="pr-6 text-xs text-emerald-700">{mensaje}</p>
          <button type="button" aria-label="Cerrar aviso" className="absolute right-2 top-1.5 text-sm leading-none text-emerald-700 hover:text-emerald-900" onClick={() => setMensaje("")}>X</button>
        </div>
      ) : (
        <div role="status" className="relative flex items-center justify-between gap-2 rounded-sm border border-green-500 bg-white px-2 py-1.5"><p className="pr-6 text-xs text-emerald-700">{mensaje}</p><button type="button" aria-label="Cerrar aviso" onClick={() => setMensaje("")} className="absolute right-2 top-1.5 text-sm leading-none text-emerald-700 hover:text-emerald-900">X</button></div>
      ))}
      {!cargando && !error && (!datos || !datos.autenticado) && <section className={`${CARD} p-5`}>
        <h2 className="text-sm font-medium">Accedé a tu cuenta</h2>
        <p className="mt-1 text-xs leading-5 text-tinta-apagado">Para ingresar a tu panel, solicitá un nuevo código de seis dígitos desde Iniciar sesión.</p>
        <Link to={`${BASE}?acceso=ingreso`} className={`${BTN_PRIMARIO} mt-3`}>Iniciar sesión <ArrowRight size={13}/></Link>
      </section>}

      {!cargando && datos?.autenticado && <>
        <details className={`${CARD} overflow-hidden group`} aria-label="Datos personales">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 sm:px-5 [&::-webkit-details-marker]:hidden">
            <div className="flex items-center gap-2"><UserRound size={16} className="text-azulSuave"/><h2 className="text-sm font-medium">Datos personales</h2></div>
            <ChevronDown size={14} className="transition group-open:rotate-180" />
          </summary>
          <div className="grid gap-x-6 gap-y-4 border-t border-borde p-4 sm:grid-cols-2 sm:p-5">
            <CampoInfo etiqueta="Email confirmado" valor={datos.email || "—"}/>
            <CampoInfo etiqueta="Nombre y apellido" valor={personal.nombre}/>
            <CampoInfo etiqueta="Nombre emprendimiento" valor={personal.emprendimiento}/>
            <div>
              <p className="mb-1 text-xs font-medium">Logo del emprendimiento (opcional)</p>
              <div className="flex items-center gap-3">
                {logoEmprendimiento
                  ? <img src={logoEmprendimiento} alt="Logo del emprendimiento" className="h-11 w-11 shrink-0 rounded-full border border-borde object-cover" />
                  : <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-azul text-base font-medium text-white">{(personal?.emprendimiento || "T").trim().charAt(0).toUpperCase()}</span>}
                <div className="min-w-0">
                  <label className="inline-block cursor-pointer rounded-sm border border-borde bg-white px-2.5 py-1.5 text-xs font-medium text-tinta">Subir logo<input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={subirLogo} /></label>
                  {logoEmprendimiento && <button type="button" onClick={quitarLogo} className="ml-2 rounded-sm border border-borde bg-white px-2.5 py-1.5 text-xs font-medium text-tinta">Quitar</button>}
                  <p className="mt-1 text-[11px] leading-4 text-tinta-apagado">El logo se verá en la vista previa del feed e historias.</p>
                  {errorLogo && <p role="alert" className="mt-1 text-[11px] text-red-700">{errorLogo}</p>}
                </div>
              </div>
            </div>
            <CampoInfo etiqueta="WhatsApp" valor={personal.whatsapp}/>
            <CampoInfo etiqueta="País" valor={personal.pais}/>
            {urlWebSegura(personal.web) && <CampoInfo etiqueta="Web o enlace principal" valor={<a className="text-azul underline underline-offset-2" href={urlWebSegura(personal.web)} rel="noopener noreferrer" target="_blank">{personal.web}</a>}/>}
          </div>
        </details>

        {pedidos.length === 0 ? <>
          <details className={`${CARD} group`} id="cuentas-nuevo" aria-label="Cuentas">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 [&::-webkit-details-marker]:hidden"><span className="flex items-center gap-2"><Globe size={16} className="text-hoja"/><span className="text-sm font-medium">Cuentas</span></span><ChevronDown size={13} className="transition group-open:rotate-180"/></summary>
            <div className="space-y-3 border-t border-borde p-4">
              <p className="text-xs leading-5 text-tinta-apagado">Facebook e Instagram estarán disponibles para conectar después de preparar tu primera semana.</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {["facebook","instagram"].map(red => <div key={red} className="flex items-center gap-2 rounded-sm border border-borde bg-crema px-3 py-2">
                  <LogoRed red={red} size={20}/><span className="text-xs font-medium">{redLabel(red)}</span><span className="ml-auto text-[11px] text-tinta-apagado">Sin conectar</span>
                </div>)}
              <div className="flex items-center gap-2 rounded-sm border border-borde bg-crema px-3 py-2 opacity-60"><img src="/threads.png" alt="Threads" width={20} height={20} className="shrink-0 object-contain" style={{ width: 20, height: 20 }}/><span className="text-xs font-medium">Threads</span><span className="ml-auto text-[11px] text-tinta-apagado">Próximamente</span></div>
              </div>
            </div>
          </details>
          <section className={`${CARD} space-y-3 p-4`}>
            <h2 className="text-sm font-medium">Programá tu primera semana</h2>
            <p className="text-xs leading-5 text-tinta-apagado">Prepará tu contenido semanal y envialo para que lo revisemos y publiquemos en tus cuentas.</p>
            <button type="button" className={`${BTN_PRIMARIO} text-[12px]`} onClick={() => setConfigurando(v=>!v)}>
              {configurando ? "Cerrar" : "Programá tu primera semana"} <ChevronDown size={13}/>
            </button>
          </section>
          {configurando && <ErrorBoundaryEditor onCerrar={() => setConfigurando(false)}><EditorPrimeraSemana perfil={detallesPanel?.perfil || datos?.perfil || {}} email={datos?.email || ""} alFinalizar={() => {try { /* tutorial paso 2: sin scroll automatico a Cuentas */; } catch {} setConfigurando(false); cargarPanel(); setMensaje("Estamos revisando tu pedido. Recibirás pronto un correo con la confirmación."); try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch {}}} /></ErrorBoundaryEditor>}
        </> : pedidos.map((p) => {
          const redes = Array.isArray(p.redes) ? p.redes : [];
          const contenidos = Array.isArray(p.contenidos) ? p.contenidos : [];
          const detalle = detallesPanel.detalles?.[p.pedidoId];
          const semanasPagadas = detallesPanel.semanasPagadas?.[p.pedidoId] || [];
          const ig = detalle?.cuentas?.instagram || instagramPorPedido[p.pedidoId];
          const facebook = detalle?.cuentas?.facebook !== undefined ? detalle.cuentas.facebook : p.facebook;
          const cuentasConectadas = redes.length > 0 && redes.every(red => red === "facebook" ? Boolean(facebook) : Boolean(ig));
          const redesCuentas = ["facebook", "instagram"];
          const redesConectadas = ["facebook", "instagram"].filter(red => red === "facebook" ? Boolean(facebook) : Boolean(ig));
          const contenidosVistos = detalle?.contenidos?.length ? detalle.contenidos : contenidos;
          const solicitud = solicitudes[p.pedidoId];
          const pruebaActiva = tieneEstadoActivo(p);

          const prueba = detalle?.prueba || p.prueba;
          const publicados = contenidosVistos.reduce((s, c) => s + redes.filter(red => {
            if (String(c.id||'').startsWith('historia-') && red !== 'instagram') return false;
            return c.publicadoEn?.includes?.(red) || c.estadoPorRed?.[red] === "publicado";
          }).length, 0);
          const programados = contenidosVistos.reduce((s, c) => s + redes.filter(red => {
            if (String(c.id||'').startsWith('historia-') && red !== 'instagram') return false;
            return ["programado", "publicado"].includes(c.estadoPorRed?.[red] || c.estado);
          }).length, 0);
          const total = redes.length * 4 + contenidosVistos.filter(c => String(c.id||'').startsWith('historia-')).length;
          const programacionConfirmada = total > 0 && programados === total &&
            contenidosVistos.every(c => [c.fechaHoraDefinitiva, c.fechaProgramada, c.programadoPara]
              .some(valor => valor && Number.isFinite(Date.parse(valor))));
          const autorizacionLista = p.modalidad !== "prueba_gratuita" || pruebaActiva || programacionConfirmada || Boolean(solicitud?.vigente && !solicitud?.requiereNuevaConfirmacion);
          const archivosPorCorregir = p.estadoContenidos === "correccion_solicitada";
          // FIX desfasaje: el mensaje "El contenido 4 tiene una corrección pendiente" viene de solicitud.motivos
          // (se actualiza sin recargar al apretar Actualizar requisitos), y "Corregir archivos observados" venía de
          // p.estadoContenidos (solo se actualiza al recargar). Por eso aparecía uno antes y otro después.
          // Ahora los dos dependen de la misma variable: si cualquiera de los dos dice que hay corrección,
          // aparecen los dos juntos, sin recargar y sin confusión.
          const hayCorreccion = archivosPorCorregir || Boolean(solicitud?.motivos?.some(m => String(m).toLowerCase().includes("correcci")));
          const archivosIncompletos = ["pendiente_carga", "en_preparacion", "en_revision", "pendiente_revision", "pendiente_aprobacion", "correccion_solicitada", "en_preparacion_archivos"].includes(p.estadoContenidos) && (!solicitudes[p.pedidoId] || (solicitudes[p.pedidoId]?.motivos || []).some(m => String(m).includes("Continuá con la carga")));
          return <article key={p.pedidoId} className="space-y-5">
            <details className={`${CARD} group`} aria-label="Cuentas">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 sm:px-5 [&::-webkit-details-marker]:hidden"><span className="flex items-center gap-2"><Globe size={16} className="text-hoja"/><span className="text-sm font-medium">Cuentas</span></span><ChevronDown size={13} className="transition group-open:rotate-180"/></summary>
              <div className="space-y-3 border-t border-borde p-4 sm:p-5">
              <p className="text-xs leading-5 text-tinta-apagado">{redesConectadas.length === 2 ? "Tus cuentas están conectadas. Ahora podemos publicar automáticamente tu contenido programado." : "Conectá Facebook e Instagram. Podés usar en la próxima semana cualquier red que tengas conectada, aunque no la hayas usado en la Semana 1."}</p>
              {redesCuentas.map((red) => {
                const conexion = red === "facebook" ? facebook : ig;
                const conectada = Boolean(conexion);
                return <div key={red} className="flex flex-wrap items-center justify-between gap-3 border-t border-borde py-3 first:border-t-0">
                  <div className="flex min-w-0 items-center gap-3">
                    <LogoRed red={red} size={25}/>
                    <div className="min-w-0"><p className="text-xs font-medium text-tinta">{redLabel(red)}</p>
                    {conectada ? <><p className="max-w-xs truncate text-xs text-tinta-suave">{red === "facebook" ? conexion.nombre || "Página conectada" : `@${conexion.usuario}`}</p>
                      {conexion.pageId && <p className="text-[11px] text-tinta-apagado">ID: {conexion.pageId}</p>}
                      <p className="text-[11px] text-tinta-apagado">Estado: conectada</p></>
                      : <p className="text-[11px] text-tinta-apagado">{red === "instagram" && instagramError ? "Estado de conexión no disponible" : "Sin conectar"}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {conectada ? <Etiqueta valor="conectada" texto="Conectada"/> : <button type="button" className={BTN_HOJA} disabled={Boolean(accionInstagram || accionFacebook || tieneSubidaPendiente(p))}
                      onClick={() => { if (tieneSubidaPendiente(p)) return; red === "facebook" ? conectarFacebook(p.pedidoId) : conectarInstagram(p.pedidoId); }}>
                      {((red === "facebook" && accionFacebook === p.pedidoId) || (red === "instagram" && accionInstagram === p.pedidoId)) ? "Conectando..." : "Conectar"}
                    </button>}
                    {conectada && <button type="button"
                      className="rounded-sm border border-borde bg-white px-2.5 py-1.5 text-xs font-medium text-tinta-suave hover:bg-crema disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={p.estadoServicio !== "sin_activar" || Boolean(accionInstagram || accionFacebook)}
                      title={p.estadoServicio === "sin_activar" ? "Desconectar cuenta" : "No podés desconectar mientras haya una semana activa o publicaciones pendientes."}
                      onClick={() => red === "facebook" ? desconectarFacebook(p.pedidoId) : desconectarInstagram(p.pedidoId)}>
                      Desconectar
                    </button>}
                  </div>
                </div>;
              })}
              {/* Threads: proximo. No se conecta todavia. */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-borde py-3 opacity-60">
                <div className="flex min-w-0 items-center gap-3">
                  <img src="/threads.png" alt="Threads" width={25} height={25} className="shrink-0 object-contain" style={{ width: 25, height: 25 }} />
                  <div className="min-w-0"><p className="text-xs font-medium text-tinta">Threads</p>
                    <p className="text-[11px] text-tinta-apagado">Próximamente</p></div>
                </div>
              </div>
              {instagramError && <p className="mt-2 text-[11px] text-amber-700">Estado de Instagram temporalmente no disponible: {instagramError}</p>}
              </div>
            </details>

            <section className={`${CARD} overflow-hidden`} aria-label="Resumen de prueba gratuita">
              <div className="border-t-4 border-naranja bg-naranja-bg px-4 py-3 sm:px-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div><h2 className="text-sm font-medium text-tinta">{p.modalidad === "prueba_gratuita" ? "Semana 1" : "Resumen de tu plan"}</h2><p className="mt-0.5 text-xs text-[#475467]">{p.modalidad === "prueba_gratuita" ? "Prueba gratuita" : "Plan contratado"}</p></div>
                  <Etiqueta valor={p.estadoServicio} color="border-[#E8893B] bg-naranja-bg text-naranja-texto"/>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 p-4 text-xs sm:p-5">
                <CampoInfo etiqueta="Redes elegidas" valor={redes.map(redLabel).join(" · ") || "—"}/>
                <CampoInfo etiqueta="Estado" valor={pruebaActiva ? "En curso" : estado(prueba?.estado || p.estadoServicio)}/>
                <CampoInfo etiqueta="Publicaciones programadas" valor={pruebaActiva ? `${programados}/${total}` : "Aún sin activar"}/>
                <CampoInfo etiqueta="Publicaciones realizadas" valor={pruebaActiva ? `${publicados}/${total}` : "Sin publicaciones"}/>
                {pruebaActiva && prueba?.inicioEn && <CampoInfo etiqueta="Desde" valor={fechaLocal(prueba.inicioEn, detalle?.zonaHoraria).replace(/\d{1,2}:\d{2}/,'00:00')}/>}
                {pruebaActiva && prueba?.finEn && <CampoInfo etiqueta="Hasta" valor={fechaLocal(prueba.finEn, detalle?.zonaHoraria).replace(/\d{1,2}:\d{2}/,'00:00')}/>}
              </div>
              {pruebaActiva && prueba?.finEn && <p className="border-t border-borde px-4 py-3 text-xs text-tinta sm:px-5">{textoQuedan(prueba.finEn, detalle?.zonaHoraria)}</p>}{pruebaActiva && textoProximoContenido(contenidosVistos, detalle?.zonaHoraria) && <p className="border-t border-borde px-4 py-3 text-xs text-tinta-suave sm:px-5">{textoProximoContenido(contenidosVistos, detalle?.zonaHoraria)}</p>}{total > 0 && publicados === total && <p className="border-t border-borde px-4 py-3 text-xs text-emerald-700 sm:px-5">Todos tus contenidos se publicaron correctamente.</p>}
              {p.modalidad === "prueba_gratuita" && <p className="border-t border-borde px-4 py-3 text-xs leading-5 text-tinta-suave sm:px-5">Te notificaremos por correo cuando tu prueba gratuita esté por finalizar.</p>}
            </section>

            <details id={`contenido-${p.pedidoId}`} className={`${CARD} group`} aria-label="Contenido programado"
              onToggle={e => {
                if (!e.currentTarget.open || p.modalidad !== "prueba_gratuita" ||
                    p.estadoServicio !== "sin_activar" || solicitudes[p.pedidoId] ||
                    erroresSolicitud[p.pedidoId]) return;
                consultarSolicitud(p.pedidoId);
              }}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden sm:px-5">
                <h2 className="text-sm font-medium">Contenido programado • Semana 1</h2><ChevronDown size={15} className="shrink-0 text-tinta-apagado transition group-open:rotate-180" />
              </summary>
              <div className="border-t border-borde p-4 sm:p-5">
              {redes.map(red => <div key={red} className="mb-4 last:mb-0">
                <div className="mb-2 flex items-center gap-2 border-b border-borde pb-2"><LogoRed red={red} size={18}/><h3 className="text-xs font-medium">{redLabel(red)}</h3></div>
                <div className="space-y-1">{contenidosVistos.length ? contenidosVistos.filter(c => red !== 'facebook' || !String(c.id||'').startsWith('historia-')).map((c, i) => {
                  const url = enlacePublicado(c, red);
                  const estadoPorRed = c.estadoPorRed?.[red] || c.estado;
                  const sinFecha = ![c.fechaHoraDefinitiva, c.fechaProgramada, c.programadoPara]
                    .some(valor => valor && Number.isFinite(Date.parse(valor)));
                  const estadoVisible = ["rechazado", "correccion_solicitada", "error"].includes(estadoPorRed)
                    ? "Requiere corrección"
                    : sinFecha ? "Por confirmar" : undefined;
                  const esPrimeraHistoria = String(c.id||'').startsWith('historia-') && contenidosVistos.filter(x => red !== 'facebook' || !String(x.id||'').startsWith('historia-')).findIndex(x => String(x.id||'').startsWith('historia-')) === i;
                      return <>{esPrimeraHistoria && red === "insta"+"gram" && <div className="mt-2 flex items-center gap-2 border-t border-b border-borde pt-3 pb-3"><Camera size={14} className="shrink-0 text-naranja"/><h4 className="text-xs font-medium">Historias</h4></div>}<div key={`${red}:${c.id || i}`} className="flex flex-wrap items-center justify-between gap-3 border-b border-borde py-3 last:border-b-0 text-xs">
                    <div className="min-w-0 space-y-1">
                      <p className="font-medium text-tinta">{String(c.id||'').startsWith('historia-') ? `Historia ${String(c.id).replace('historia-','')} · ${nombreTipo(c.tipo)}` : `Contenido ${contenidosVistos.filter(x => !String(x.id||'').startsWith('historia-')).findIndex(x => x.id===c.id)+1} · ${nombreTipo(c.tipo)}`}</p>
                      <p className="text-[11px] text-tinta-apagado">{fechaContenido(c, detalle?.zonaHoraria)}</p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <Etiqueta valor={estadoPorRed} texto={estadoVisible}/>
                      
                      {url && red !== "instagram" && <>
                        <a href={url} target="_blank" rel="noopener noreferrer"
                          className={`${BTN_SECUNDARIO} text-[11px]`}>Ver publicación <ExternalLink size={12}/></a>
                        {red === "instagram" && <button type="button" className={`${BTN_SECUNDARIO} text-[11px]`}
                          onClick={() => navigator.clipboard.writeText(url)
                            .then(() => setMensaje("Enlace de Instagram copiado. Abrilo en la app si el navegador no lo muestra."))
                            .catch(() => setError("No se pudo copiar el enlace. Abrí la publicación desde Instagram."))}>
                          Copiar enlace
                        </button>}
                      </>}
                    </div>
                  </div></>;
                }) : <p className="py-2 text-xs text-tinta-apagado">Todavía no hay contenidos cargados.</p>}</div>
                {Array.isArray(p.historias) && p.historias.length > 0 && <div className="mt-3 space-y-1"><div className="flex items-center gap-2 border-t border-borde pt-3 pb-1"><Camera size={14} className="shrink-0 text-naranja"/><h4 className="text-xs font-medium">Historias</h4></div>{p.historias.map((h, i) => <div key={h.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-borde py-3 last:border-b-0 text-xs"><div className="min-w-0 space-y-1"><p className="font-medium text-tinta">Historia {i + 1} · {h.tipo === "reel" ? "Video" : "Imagen"} 9:16</p><p className="text-[11px] text-tinta-apagado">{fechaContenido(h, detalle?.zonaHoraria)} · {h.llevaEnlace || h.modo === "con_notificacion" ? "Con notificación" : "Automática"}{h.textoEnlace ? ` · ${h.textoEnlace}` : ""}</p></div><Etiqueta valor={h.estado} texto={h.estado === "publicado" ? undefined : "Por confirmar"} /></div>)}</div>}
                {contenidosVistos.filter(h => String(h.id || '').startsWith('historia-') && h.soloAviso && h.fechaHoraDefinitiva && new Date(h.fechaHoraDefinitiva) <= new Date() && !JSON.stringify(h.estadoPorRed || '').includes('publicada') && h.estado !== 'publicada').length > 0 && (
                  <div style={{ border: '1px solid #f59e0b', background: '#fffbeb', borderRadius: 8, padding: 12, marginTop: 12 }}>
                    <h3 style={{ margin: '0 0 8px 0' }}>Historias por publicar</h3>
                    <p style={{ margin: '0 0 12px 0' }}>Publicalas a mano desde tu app. Descarga el archivo, subilo a tu historia y agrega el enlace / sticker que indicaste.</p>
                    {contenidosVistos.filter(h => String(h.id || '').startsWith('historia-') && h.soloAviso && h.fechaHoraDefinitiva && new Date(h.fechaHoraDefinitiva) <= new Date() && !JSON.stringify(h.estadoPorRed || '').includes('publicada') && h.estado !== 'publicada').map(h => (
                      <div key={h.id} style={{ borderTop: '1px solid #fde68a', paddingTop: 10, marginTop: 10 }}>
                        <div><strong>{'Historia ' + String(h.id || '').replace('historia-', '')}</strong>{h.textoEnlace ? (' - ' + h.textoEnlace) : ''}</div>
                        <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                          {(h.archivoUrl || (h.archivos && h.archivos[0])) ? (<a href={h.archivoUrl || h.archivos[0]} download target="_blank" rel="noreferrer" style={{ padding: '8px 12px', background: '#4A7BD6', color: 'white', borderRadius: 6, textDecoration: 'none' }}>Descargar</a>) : null}
                          <button onClick={async () => { try { const r = await fetch('/api/servicios/publicaciones/marcar-historia-publicada', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pedidoId: p.pedidoId, contenidoId: h.contenidoId || h.id, semanaId: p.pedidoId, numeroSemana: 1 }) }); const j = await r.json().catch(() => ({})); if (j.ok) window.location.reload(); else alert((j.error || 'No se pudo marcar') + ' | ' + JSON.stringify(j.debug || {})); } catch (e) { alert('No se pudo marcar'); } }} style={{ padding: '8px 12px', background: '#16a34a', color: 'white', border: 0, borderRadius: 6, cursor: 'pointer' }}>Marcar como publicada</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>)}
                
              {/* La autorización sigue siendo explícita cuando el servidor la exige.
                  No se muestra otro paso mientras el pedido está en revisión. */}
              {/* FIX círculo admin <-> cliente: el check aparece aunque listaParaSolicitud sea false.
                  Antes el cliente no podía autorizar porque admin no había marcado revisado,
                  y admin no podía avanzar porque faltaba la autorización.
                  El servidor en /solicitud/confirmar sigue validando todo. */}
              {p.modalidad === "prueba_gratuita" && !tieneEstadoActivo(p) && p.estadoServicio !== "activado" && (!solicitud?.vigente || solicitud?.requiereNuevaConfirmacion || !solicitud) && (cuentasConectadas || solicitud?.motivos?.length > 0) && (
                <div id={`autorizacion-${p.pedidoId}`} className="mt-4 space-y-2 border-t border-borde pt-3">
                  {solicitud?.motivos?.length > 0 && <p className="flex items-start gap-2 text-xs text-amber-700"><CloudUpload size={16} className="mt-0.5 shrink-0" /> <span>{solicitud.motivos.join(" · ")}</span></p>}
                  {!tieneSubidaPendiente(p) && (<label className="flex items-start gap-2 text-xs leading-5 text-tinta-suave">
                    <input type="checkbox" className="mt-1 accent-azul"
                      checked={Boolean(confirmacionesSolicitud[p.pedidoId])}
                      onChange={e => setConfirmacionesSolicitud(v => ({ ...v, [p.pedidoId]: e.target.checked }))}/>
                    <span>Autorizo la programación y publicación de contenido en las cuentas seleccionadas</span>
                  </label>)}
                  {solicitud?.revision && confirmacionesSolicitud[p.pedidoId] && !gestionandoSolicitud && (<button type="button" className={BTN_PRIMARIO}
                    onClick={() => registrarSolicitud(p.pedidoId)}>Autorizar publicación <Send size={13}/></button>)}
                </div>
              )}
              {p.modalidad === "prueba_gratuita" && solicitud?.vigente && p.estadoServicio === "sin_activar" && (
                <div className="mt-3 flex justify-end">
                  {!estaAprobadoOActivado(p) && (<button type="button" className="text-[11px] text-tinta-apagado underline underline-offset-2 disabled:opacity-50"
                    disabled={Boolean(gestionandoSolicitud)} onClick={() => revocarSolicitud(p.pedidoId)}>Revocar autorización</button>)}
                </div>
              )}
              {erroresSolicitud[p.pedidoId] && <p role="alert" className="mt-2 text-xs text-red-700">{erroresSolicitud[p.pedidoId]}</p>}
              {archivosIncompletos && (
                <details id={`archivos-${p.pedidoId}`} className="mt-4 rounded-sm border border-amber-200 bg-amber-50/50 p-3" open={undefined}
                  onToggle={e => { const abierto = e.currentTarget.open; setArchivosAbiertos(v => ({ ...v, [p.pedidoId]: abierto })); }}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-medium text-amber-900 [&::-webkit-details-marker]:hidden">
                    {"Completar archivos pendientes"}
                    <ChevronDown size={13}/>
                  </summary>
                  {archivosAbiertos[p.pedidoId] && <ArchivosPedido pedido={{ id: p.pedidoId }}/>}
                </details>
              )}
              </div>
            </details>

            {semanasPagadas.map(semana => {
              const finalizada = semana.estado === "finalizada";
              const futura = semana.inicio && new Date(semana.inicio).getTime() > Date.now();
              return <div key={semana.id} className="space-y-3">
                <section className={`${CARD} overflow-hidden`} aria-label={`Semana ${semana.numeroSemana}`}>
                  <div className="flex items-center justify-between gap-3 border-t-4 border-azulSuave bg-azulFondo px-4 py-3 sm:px-5">
                    <div><h2 className="text-sm font-medium text-tinta">Semana {semana.numeroSemana}</h2><p className="mt-0.5 text-xs text-[#475467]">Semana pagada · 7 días</p></div>
                    <Etiqueta valor={finalizada ? "finalizado" : futura ? "programado" : "activo"} texto={finalizada ? "Finalizada" : futura ? "Programada" : "Activo"} color="border-azul bg-azulFondo text-[#2F5AA8]"/>
                  </div>
                  <div className="grid grid-cols-2 gap-4 p-4 text-xs sm:p-5">
                    <CampoInfo etiqueta="Redes elegidas" valor={semana.redes.map(redLabel).join(" · ")}/>
                    <CampoInfo etiqueta="Estado" valor={finalizada ? "Finalizada" : futura ? "Próxima" : "En curso"}/>
                    <CampoInfo etiqueta="Publicaciones programadas" valor={`${semana.programadas}/${semana.total}`}/>
                    <CampoInfo etiqueta="Publicaciones realizadas" valor={`${semana.realizadas}/${semana.total}`}/>
                    <CampoInfo etiqueta="Desde" valor={fechaLocal(semana.inicio,semana.zonaHoraria).replace(/\d{1,2}:\d{2}/,'00:00')}/>
                    <CampoInfo etiqueta="Hasta" valor={fechaLocal(semana.fin,semana.zonaHoraria).replace(/\d{1,2}:\d{2}/,'00:00')}/>
                  </div>
                  {!finalizada && semana.fin && <p className="border-t border-borde px-4 py-3 text-xs text-tinta-suave sm:px-5">{textoQuedan(semana.fin, semana.zonaHoraria)}</p>}{!finalizada && textoProximoContenido(semana.contenidos, semana.zonaHoraria) && <p className="border-t border-borde px-4 py-3 text-xs text-tinta-suave sm:px-5">{textoProximoContenido(semana.contenidos, semana.zonaHoraria)}</p>}<p className="border-t border-borde px-4 py-3 text-xs text-tinta-apagado sm:px-5">Podés consultar el avance de tu semana contratada desde este panel.</p>
                </section>
                <details className={`${CARD} group`} aria-label={`Contenido programado de Semana ${semana.numeroSemana}`}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden sm:px-5">Contenido programado · Semana {semana.numeroSemana} <ChevronDown size={13} className="group-open:rotate-180"/></summary>
                  <div className="space-y-4 border-t border-borde p-4 sm:p-5">
                    {semana.redes.map(red => <div key={red}>
                      <div className="mb-2 flex items-center gap-2"><LogoRed red={red} size={17}/><h3 className="text-xs font-medium">{redLabel(red)}</h3></div>
                      {semana.contenidos.map((c,i) => {
                        const enlace=enlacePublicado(c,red);
                        const estadoRed=c.estadoPorRed?.[red]||"programado";
                        return <div key={`${red}-${c.id||i}`} className="flex flex-wrap items-center justify-between gap-3 border-t border-borde py-3 text-xs">
                          <div><p className="font-medium">Contenido {i+1} · {nombreTipo(c.tipo)}</p>
                            <p className="text-[11px] text-tinta-apagado">{fechaContenido(c,semana.zonaHoraria)}</p></div>
                          <div className="flex flex-wrap items-center gap-2"><Etiqueta valor={estadoRed}/>
                            {estadoRed === "publicado" && red !== "instagram" && enlace && <a href={enlace} target="_blank" rel="noopener noreferrer" className={`${BTN_SECUNDARIO} text-[11px]`}>Ver publicación <ExternalLink size={12}/></a>}
                            
                          </div>
                        </div>;
                      })}
                      {red === "instagram" && Array.isArray(semana.historias) && semana.historias.length > 0 && semana.historias.map((h, hi) => {
        const estadoHist = (h.estadoPorRed?.instagram === 'publicada' || h.estadoPorRed?.facebook === 'publicada' || h.estado === 'publicada' || h.publicadaManualEn) ? 'publicada' : 'programado';
        const fechaHistRaw = (estadoHist === 'publicada' && h.publicadaManualEn) ? h.publicadaManualEn : (h.fechaHoraDefinitiva || h.publicadaManualEn || '');
        const fechaHist = fechaHistRaw ? new Date(fechaHistRaw).toLocaleString('es-AR', { timeZone: semana.zonaHoraria || 'America/Argentina/Buenos_Aires', weekday: 'long', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).replace(',', ',') + ' hs' : 'Horario pendiente';
        return (<div key={'hist-' + (h.contenidoId || h.id || hi)} className="flex flex-wrap items-center justify-between gap-3 border-t border-borde py-3 text-xs"><div><p className="font-medium">Historia {(h.numero || (hi + 1))} · {(h.tipo === 'reel' ? 'Video' : 'Imagen')}</p><p className="text-[11px] text-tinta-apagado">{fechaHist}</p></div><div className="flex flex-wrap items-center gap-2"><Etiqueta valor={estadoHist === 'publicada' ? 'publicado' : 'programado'} /></div></div>);
      })}
      {red === "instagram" && Array.isArray(semana.historias) && semana.historias.length > 0 && (<>
{( (semana.historias || []).filter(h => h.soloAviso && h.fechaHoraDefinitiva && new Date(h.fechaHoraDefinitiva) <= new Date() && !JSON.stringify(h.estadoPorRed || '').includes('publicada') && h.estado !== 'publicada' && !h.publicadaManualEn).length > 0 ) && (
  <div style={{ border: '1px solid #f59e0b', background: '#fffbeb', borderRadius: 8, padding: 12, marginBottom: 12 }}>
    <h3 style={{ margin: '0 0 8px 0' }}>Historias por publicar</h3>
    <p style={{ margin: '0 0 12px 0' }}>Publicalas a mano desde tu app. Descarga el archivo, subilo a tu historia y agrega el enlace / sticker que indicaste.</p>
    {(semana.historias || []).filter(h => h.soloAviso && h.fechaHoraDefinitiva && new Date(h.fechaHoraDefinitiva) <= new Date() && !JSON.stringify(h.estadoPorRed || '').includes('publicada') && h.estado !== 'publicada' && !h.publicadaManualEn).map(h => (
      <div key={h.id} style={{ borderTop: '1px solid #fde68a', paddingTop: 10, marginTop: 10 }}>
        <div><strong>{h.etiqueta || ('Historia ' + (h.numero || ''))}</strong>{h.textoEnlace ? (' - ' + h.textoEnlace) : ''}</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
          {(h.archivoUrl || (h.archivos && h.archivos[0])) ? (<a href={h.archivoUrl || h.archivos[0]} download target="_blank" rel="noreferrer" style={{ padding: '8px 12px', background: '#4A7BD6', color: 'white', borderRadius: 6, textDecoration: 'none' }}>Descargar</a>) : null}
          <button onClick={async () => { try { const r = await fetch('/api/servicios/publicaciones/marcar-historia-publicada', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pedidoId: (typeof p !== 'undefined' && p?.pedidoId) || semana.pedidoId || semana._id || semana.id, contenidoId: h.contenidoId || h.id || ('historia-' + (h.numero || '')), semanaId: semana.id || semana._id, numeroSemana: semana.numeroSemana }) }); const j = await r.json().catch(() => ({})); if (j.ok) window.location.reload(); else alert((j.error||'No se pudo marcar') + ' | ' + JSON.stringify(j.debug||{})); } catch (e) { alert('No se pudo marcar'); } }} style={{ padding: '8px 12px', background: '#16a34a', color: 'white', border: 0, borderRadius: 6, cursor: 'pointer' }}>Marcar como publicada</button>
      </div>
      </div>
    ))}
  </div>
)}
</>)}
                    </div>)}
                  </div>
                </details>
              </div>;
            })}

            {p.pedidoId === pedidoPrincipal?.pedidoId && renovacionReal && ["en_revision","aprobado"].includes(renovacionReal.estado) && (
              <section className={`${CARD} space-y-2 p-4 sm:p-5`} aria-label="Renovación bancaria pendiente">
                <h2 className="text-sm font-medium">Renovación bancaria</h2>
                <p className="text-xs text-tinta-suave">Pedido: <span className="break-all">{renovacionReal.pedidoId}</span></p>
                <Etiqueta valor="verificando" texto={renovacionReal.estado === "en_revision" ? "Pendiente" : "Pago aprobado · pendiente de activación"}/>
              </section>
            )}
            {p.pedidoId === pedidoPrincipal?.pedidoId && renovacionReal?.estado === "activada" && renovacionReal.configuracionEstado !== "programada" && (
              <section className="space-y-3" aria-label="Semana pagada">
                <h2 className="text-sm font-medium">Semana {renovacionReal.numeroSemana || 2} · pagada</h2>
                {renovacionReal.configuracionEstado === "programada" ?
                  <p role="status" className="text-xs text-emerald-700">Contenidos aprobados y programados. Consultá los detalles de la semana debajo de Semana 1.</p> :
                renovacionReal.configuracionEstado === "en_revision" ?
                  <p role="status" className="text-xs text-tinta-suave">Recibimos tu pedido. Está pendiente de revisión administrativa; todavía no están programados.</p> :
                  <button type="button" id="programar-semana-2" className={BTN_PRIMARIO}
                    onClick={() => setConfigurandoSemana2(v=>!v)}>
                    {configurandoSemana2 ? "Cerrar editor" : renovacionReal.configuracionEstado === "en_preparacion" ? "Continuar preparación" : "Programar nueva semana"} <ChevronDown size={13}/>
                  </button>}
                {configurandoSemana2 && !["en_revision","aprobada","programada"].includes(renovacionReal.configuracionEstado) &&
                  <EditorPrimeraSemana key={renovacionReal.id}
                    perfil={{...datos.perfil,...detallesPanel.perfil, nombreApellido:personal.nombre, emprendimiento:personal.emprendimiento, whatsapp:personal.whatsapp}}
                    email={datos.email} pedidoRenovacion={renovacionReal} inicioSemana={semanasPagadas[semanasPagadas.length - 1]?.fin || p.prueba?.fin || p.fin || null}
                    alFinalizar={() => {
                      try { localStorage.removeItem("destacar-cuentas"); } catch {} setConfigurandoSemana2(false);
                      setRenovacionReal(prev => prev && ({...prev,configuracionEstado:"en_revision"}));
                      setMensaje("La semana pagada fue enviada a revisión administrativa."); try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch {}
                      cargarRenovacionReal(p.pedidoId).catch(() => {});
                    }}/>
                }
                {renovacionReal.configuracionEstado === "en_revision" && Array.isArray(renovacionReal.resumenContenidos) &&
                  <details className="rounded-sm border border-borde p-3">
<summary className="cursor-pointer text-xs font-medium">Ver contenidos de la semana <ChevronDown size={13} className="inline"/></summary>
                    <div className="mt-3 space-y-2 border-t border-borde pt-3">
                      {(renovacionReal.redes || []).length > 0 && (<p className="flex flex-wrap items-center gap-4 text-xs font-medium">{["facebook", "instagram"].filter(red => (renovacionReal.redes || []).includes(red)).map(red => (<span key={red} className="inline-flex items-center gap-1.5"><LogoRed red={red} size={16} />{redLabel(red)}</span>))}</p>)}{renovacionReal.resumenContenidos.map(c=><p key={c.numero} className="text-xs">Contenido {c.numero} · {nombreTipo(c.tipo)} · {fechaDeDiaEnSemana(c.dia, semanasPagadas[semanasPagadas.length - 1]?.fin || p.prueba?.fin || p.fin || null, detalle?.zonaHoraria)}, {horaLocalEn12Horas(c.hora)}</p>)}
                      {((Array.isArray(renovacionReal.resumenHistorias) && renovacionReal.resumenHistorias.length > 0) || (Array.isArray(semanasPagadas[semanasPagadas.length - 1]?.historias) && semanasPagadas[semanasPagadas.length - 1].historias.length > 0)) && (<><p className="flex items-center gap-1.5 pt-2 text-xs font-medium"><Camera size={14} className="text-naranja" /> Historias</p>{(renovacionReal.resumenHistorias?.length ? renovacionReal.resumenHistorias : (semanasPagadas[semanasPagadas.length - 1]?.historias || [])).map((h,hi)=><p key={`historia-${h.numero || (hi+1)}`} className="text-xs">Historia {h.numero || (hi+1)} · {h.tipo === "reel" ? "Video" : "Imagen"} · {fechaDeDiaEnSemana(h.dia || h.diaPreferido, semanasPagadas[semanasPagadas.length - 1]?.fin || p.prueba?.fin || p.fin || null, detalle?.zonaHoraria)}, {horaLocalEn12Horas(h.hora || h.horaLocalPreferida)}</p>)}</>)}
                    </div>
                  </details>}
              </section>
            )}

            <details className={`${CARD} group p-4 sm:p-5 ${autorizacionLista ? "" : "opacity-60"}`}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden" onClick={e => { if (!autorizacionLista || (renovacionReal?.estado === "activada" && ["en_preparacion","en_revision","aprobada"].includes(renovacionReal.configuracionEstado))) { e.preventDefault(); setAvisoOtraSemana(v => ({ ...v, [p.pedidoId]: true })); } }}>Configurar otra semana <ChevronDown size={13} className="group-open:rotate-180"/></summary>
              <div className="mt-3 space-y-3 border-t border-borde pt-3">
                <p className="text-xs text-tinta-apagado">Elegí en cuáles de tus redes vinculadas querés publicar</p>
                {!autorizacionLista && <p role="status" className="rounded-sm border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">Primero marcá el check de autorización y autorizá la programación de tu semana de prueba. Después de eso vas a poder configurar otra semana adicional.</p>}
                <div className="grid gap-2 sm:grid-cols-3">
                  {[{nombre:"Solo Facebook",red:"facebook",publicaciones:"Hasta 4 publicaciones",precioARS:"$5.990/semana",precioUSD:"$5 USD"},{nombre:"Solo Instagram",red:"instagram",publicaciones:"Hasta 7 publicaciones",precioARS:"$5.990/semana",precioUSD:"$5 USD"},{nombre:"Dúo",red:"ambas",publicaciones:"Hasta 11 publicaciones",precioARS:"$7.990/semana",precioUSD:"$7 USD",descuento:"Ahorrás $3.990/semana"}].map(op=><button type="button" key={op.red}
                    disabled={!autorizacionLista || (op.red==="ambas" ? !(redesConectadas.includes("instagram")&&redesConectadas.includes("facebook")) : !redesConectadas.includes(op.red))}
                    title={op.red==="ambas" ? "Conectá Facebook e Instagram en Cuentas para elegir Ambas" : "Conectá esta red en Cuentas para elegirla en la próxima semana"}
                    onClick={()=>setPlanSemanal(v=>({...v,[p.pedidoId]:op.red}))}
                    className={`relative rounded-sm border px-3 py-2 text-left disabled:cursor-not-allowed disabled:opacity-40 ${planSemanal[p.pedidoId]===op.red?"border-azul bg-azul-suave":"border-borde bg-crema"}`}>
                    {op.descuento && <span className="absolute right-2 top-2 rounded-full bg-emerald-800 px-2 py-0.5 text-[11px] font-medium text-white">{op.descuento}</span>}<div className="flex items-center gap-1.5"><span className="flex items-center gap-1">{op.red === "facebook" ? <LogoRed red="facebook" size={18} /> : op.red === "instagram" ? <LogoRed red="instagram" size={18} /> : <><LogoRed red="facebook" size={18} /><LogoRed red="instagram" size={18} /></>}</span><p className="text-sm font-medium">{op.nombre}</p></div><p className="mt-0.5 text-xs text-tinta-apagado">{op.publicaciones}</p>
                    {(personal?.pais && personal.pais !== "No informado" && personal.pais !== "Argentina") ? (
  <p className="mt-1"><span className="text-xl font-medium">{op.precioUSD.split(" ")[0]}</span><span className="text-xs font-medium text-tinta-suave"> USD/semana</span></p>
) : (
  <p className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5"><span className="text-xl font-medium">{op.precioARS.split("/")[0]}</span><span className="text-xs font-medium text-tinta-suave">/semana</span><span className="text-xs font-medium text-tinta-suave">• {op.precioUSD}/semana</span></p>
)}
                  </button>)}
                </div>
                {planSemanal[p.pedidoId] && <div className="space-y-2 border-t border-borde pt-3">
                  <p className="text-sm font-medium">Elegí como abonar</p>
                  {!avisoReembolsoCerrado && <div className="relative rounded-sm border border-black bg-white p-3 pr-8 text-xs leading-5 text-black">
                    La primera semana es gratuita. Las semanas pagadas no tienen reembolso: el pago reserva tu semana de publicación. Tu semana se publica completa: si algo falla de nuestro lado, lo reprogramamos sin costo.
                    <button type="button" aria-label="Cerrar aviso" className="absolute right-2 top-1 text-sm leading-none text-black" onClick={() => { try { localStorage.setItem("aviso-reembolso-cerrado", "1"); } catch {} setAvisoReembolsoCerrado(true); }}>×</button>
                  </div>}
                  <div className="space-y-2"><button type="button" aria-pressed={medioSemanal[p.pedidoId]==="transferencia"} data-metodo="transferencia"
 className={`flex w-full items-center justify-center gap-2 rounded-sm px-4 py-2 min-h-[40px] text-sm font-medium bg-black ${personal?.pais && personal.pais !== "No informado" && personal.pais !== "Argentina" ? " hidden" : ""} text-white transition ${medioSemanal[p.pedidoId]==="transferencia" ? " scale-[1.03] shadow-[0_12px_28px_rgba(0,0,0,0.28)]" : "opacity-90 hover:opacity-100 scale-100 shadow-none"}`}
                    onClick={()=>setMedioSemanal(v=>({...v,[p.pedidoId]:"transferencia"}))}><Landmark size={18} className="text-white" />Transferencia bancaria</button>
                    <button type="button" aria-label="Pagar con PayPal" aria-pressed={medioSemanal[p.pedidoId]==="paypal"}
 className={`flex w-full items-center justify-center rounded-sm px-4 py-2 min-h-[40px] transition ${medioSemanal[p.pedidoId]==="paypal" ? "bg-[#FFC439] scale-[1.03] shadow-[0_12px_28px_rgba(0,0,0,0.28)]" : "bg-[#FFC439] hover:brightness-95 scale-100 shadow-none"}`}
                    onClick={()=>setMedioSemanal(v=>({...v,[p.pedidoId]:"paypal"}))}><img src="/paypal-logo.png" alt="PayPal" className="h-6 w-auto" /></button></div>
                  {medioSemanal[p.pedidoId]==="paypal" &&
                    <RenovacionPaypalReal pedidoId={p.pedidoId} seleccion={planSemanal[p.pedidoId]} alActualizar={setRenovacionReal}/>}
                  {medioSemanal[p.pedidoId]==="transferencia" &&
                    <RenovacionTransferenciaReal pedidoId={p.pedidoId} seleccion={planSemanal[p.pedidoId]} alActualizar={setRenovacionReal}/>}
                </div>}
              </div>
            </details>
            {avisoOtraSemana[p.pedidoId] && (!autorizacionLista || (renovacionReal?.estado === "activada" && ["en_preparacion","en_revision","aprobada"].includes(renovacionReal.configuracionEstado))) && <p role="status" className="rounded-sm border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">{!autorizacionLista ? "Primero marcá el check de autorización y autorizá la programación de tu semana de prueba. Después de eso vas a poder configurar otra semana adicional." : `Primero enviá los contenidos de la Semana ${renovacionReal.numeroSemana || 2}. Cuando esa semana quede programada vas a poder configurar la siguiente.`}</p>}
          </article>;
        })}
      </>}
    </div>
  </main>;
}

export default function PanelClientePublicacionesConError() {
  return <ErrorBoundaryEditor><PanelClientePublicaciones /></ErrorBoundaryEditor>;
}