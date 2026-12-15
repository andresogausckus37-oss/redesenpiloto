
import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight, Check, ChevronLeft, ChevronRight, CloudUpload,
  FileImage, Film, Heart, Images, Mail, MessageCircle,
  MoreHorizontal, Send, ShieldCheck, ThumbsUp, Trash2, UserRound, UserRoundPlus, X,
  Zap, Clock, Eye, MousePointerClick, TrendingUp, Sparkles, Lock
} from "lucide-react";

const RUTA_BASE = "/publicacion-automatica";
const RUTA_PANEL = `${RUTA_BASE}/mi-panel`;
const API_SOLICITAR_CODIGO = "/api/servicios/clientes/acceso/solicitar";
const API_VERIFICAR_CODIGO = "/api/servicios/clientes/acceso/verificar";
// MODO PRUEBA: true = sin Turnstile ni codigo de 6 digitos. Para reactivar, poner false.
const ACCESO_SIN_VERIFICACION = false;


const LOGOS = {
  instagram: "/instagram.jpeg",
  facebook: "/facebook.png",
};

const CAMPO = "w-full rounded-md border border-borde bg-white px-3.5 py-2.5 text-sm font-normal text-tinta outline-none transition-all focus:border-azul focus:ring-2 focus:ring-azul-super-claro placeholder:text-tinta-apagado/60";
const CAMPO_MODAL = CAMPO.replace("py-2.5", "py-1.5") + " placeholder:text-[13px]";
const CAJA = "min-w-0 rounded-md border border-borde bg-white p-4 sm:p-5";
const BOTON = "inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-5 py-2.5 text-sm font-medium transition-all disabled:cursor-not-allowed disabled:opacity-60";
const BOTON_MODAL = BOTON.replace("inline-flex", "flex w-fit mx-auto").replace("min-h-10", "min-h-9").replace("px-5 py-2.5", "px-4 py-2").replace("text-sm", "text-[13px]");
const PAISES_REGISTRO = [
  "Argentina", "Belice", "Bolivia", "Brasil", "Chile", "Colombia", "Costa Rica",
  "Cuba", "Ecuador", "El Salvador", "España", "Estados Unidos", "Guatemala",
  "Haití", "Honduras", "México", "Nicaragua", "Panamá", "Paraguay", "Perú",
  "Puerto Rico", "República Dominicana", "Uruguay", "Venezuela",
].sort((a, b) => a.localeCompare(b, "es"));

// === TURNSTILE MANUAL CHECK ===
function VerificacionManual({ sitekey, onToken, revision, habilitado }) {
  if (ACCESO_SIN_VERIFICACION) return null;
  const ref = useRef(null);
  const widgetId = useRef(null);
  const [error, setError] = useState("");
  const [checkManual, setCheckManual] = useState(false);
  const [cargando, setCargando] = useState(false);

  // Limpia el widget anterior cuando cambia revision o se desmarca
  const limpiar = () => {
    if (widgetId.current !== null && window.turnstile) {
      try { window.turnstile.remove(widgetId.current); } catch {}
    }
    widgetId.current = null;
    onToken("");
  };

  const pintar = () => {
    if (!sitekey || !ref.current || widgetId.current !== null) return;
    if (!window.turnstile) return;
    setCargando(true);
    try {
      widgetId.current = window.turnstile.render(ref.current, {
        sitekey,
        theme: "light",
        callback: (token) => { setError(""); setCargando(false); onToken(token); },
        "expired-callback": () => { onToken(""); },
        "error-callback": (codigo) => {
          onToken("");
          setCargando(false);
          // Error típico: sitekey no autorizado para este dominio
          setError(`No fue posible conectar con la verificación (código ${codigo}). Presiona Reintentar.`);
        },
      });
    } catch {
      setCargando(false);
      setError("No se pudo mostrar la verificación. Intenta de nuevo.");
    }
  };

  useEffect(() => {
    if (!checkManual) { limpiar(); return; }
    if (!habilitado) return;
    if (!sitekey) return;
    // Si el script ya está, pintar directo. Si no, cargarlo una sola vez.
    if (window.turnstile) { pintar(); return; }
    let script = document.getElementById("turnstile-comunidad-registro");
    if (!script) {
      script = document.createElement("script");
      script.id = "turnstile-comunidad-registro";
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true; script.defer = true;
      script.onload = () => pintar();
      script.onerror = () => setError("No se pudo cargar la verificación. Revisá tu conexión e intentá de nuevo.");
      document.head.appendChild(script);
    } else {
      script.addEventListener("load", pintar, { once: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkManual, habilitado, sitekey, revision]);

  // Cuando cambia revision (después de un error de envío), resetear widget
  useEffect(() => {
    if (revision > 0) { limpiar(); setError(""); setCheckManual(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revision]);

  useEffect(() => () => { limpiar(); }, []);

  return (
    <div className="space-y-3 rounded-md border border-borde bg-white p-3">
      <label className="flex cursor-pointer items-start gap-2.5">
        <input
          type="checkbox"
          disabled={!habilitado}
          checked={checkManual}
          onChange={(e) => {
            const v = e.target.checked;
            setCheckManual(v);
            if (!v) { limpiar(); setError(""); }
          }}
          className="mt-0.5 h-4 w-4 rounded-md border-borde text-azul focus:ring-azul-super-claro"
        />
        <span className="text-xs font-medium leading-4 text-tinta">
          Confirmo que no soy un robot
        </span>
      </label>
            {checkManual && habilitado && (
        <div className="space-y-2 pt-1">
          {!sitekey ? (
            <p className="text-xs text-tinta-suave">Cargando verificación segura...</p>
          ) : (
            <div className="rounded-md bg-white p-2">
              <div ref={ref} aria-label="Verificación Cloudflare" />
              {cargando && <p className="mt-1 text-xs text-tinta-suave">Cargando verificación...</p>}
            </div>
          )}
          {error && (
            <div className="space-y-2">
              <p className="text-xs text-red-700" role="alert">{error}</p>
              <button type="button" onClick={() => { setError(""); limpiar(); setTimeout(() => pintar(), 100); }}
                className="rounded-md border border-borde bg-white px-3 py-1 text-xs font-medium text-tinta-suave transition hover:bg-slate-50">Reintentar verificación</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const TIPOS = {
  imagen: { nombre: "Imagen", icono: FileImage, formatos: ["4:5", "1:1"] },
  carrusel: { nombre: "Carrusel", icono: Images, formatos: ["4:5", "1:1"] },
  reel: { nombre: "Reel", icono: Film, formatos: ["9:16"] },
};

function crearDemostracion() {
  return Array.from({ length: 4 }, (_, indice) => ({
    id: `contenido-${indice + 1}`,
    tipo: indice === 0 || indice === 3 ? "reel" : indice === 1 ? "carrusel" : "imagen",
    formato: indice === 0 || indice === 3 ? "9:16" : "4:5",
    copy: "",
    ctaInstagram: "",
    ctaFacebook: "",
    urlFacebook: "",
    hashtags: "",
    archivos: [],
  }));
}

function LogoRed({ red, size = 24 }) {
  return (
    <img src={LOGOS[red]} alt={red === "instagram" ? "Instagram" : "Facebook"} loading="lazy" width={size} height={size} className="shrink-0 object-contain" style={{ width: size, height: size }} />
  );
}

function Campo({ etiqueta, children, nota }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-tinta">{etiqueta}</span>
      {children}
      {nota && <span className="mt-1.5 block text-[11px] font-normal leading-4 text-tinta-apagado">{nota}</span>}
    </label>
  );
}

export default function LandingPublicaciones() {
  const location = useLocation();
  const navigate = useNavigate();
  const [redes, setRedes] = useState(["instagram", "facebook"]);
  const [vistaRed, setVistaRed] = useState("instagram");
  const [contenidos, setContenidos] = useState(crearDemostracion);
  const [seleccion, setSeleccion] = useState(0);
  const [imagenActual, setImagenActual] = useState(0);
  const [negocio, setNegocio] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [mensajeLogo, setMensajeLogo] = useState("");
  const [historias, setHistorias] = useState(() => [0, 1, 2].map(() => ({ url: "", tipo: "", link: "", duracion: 0 })));
  const [historiaSel, setHistoriaSel] = useState(0);
  const [mensajeHistoria, setMensajeHistoria] = useState("");
  const [mensajeArchivo, setMensajeArchivo] = useState("");
  const [modalRegistro, setModalRegistro] = useState(false);
  const [email, setEmail] = useState("");
  const [repetirEmail, setRepetirEmail] = useState("");
  const [nombreRegistro, setNombreRegistro] = useState("");
  const [emprendimientoRegistro, setEmprendimientoRegistro] = useState("");
  const [whatsappRegistro, setWhatsappRegistro] = useState("");
  const [paisRegistro, setPaisRegistro] = useState("Argentina");
  const [webRegistro, setWebRegistro] = useState("");
  const [modoAcceso, setModoAcceso] = useState("registro");
  const [turnstileKey, setTurnstileKey] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileRevision, setTurnstileRevision] = useState(0);
  const [codigo, setCodigo] = useState("");
  const [pasoRegistro, setPasoRegistro] = useState("email");
  const [errorRegistro, setErrorRegistro] = useState("");
  const [esperandoRegistro, setEsperandoRegistro] = useState(false);
  const urlsTemporales = useRef(new Set());

  useEffect(() => () => {
    for (const url of urlsTemporales.current) URL.revokeObjectURL(url);
    urlsTemporales.current.clear();
  }, []);

  if (location.hash.startsWith("#pedido=")) {
    return <Navigate replace to={{ pathname: RUTA_PANEL, hash: location.hash }} />;
  }

  const contenido = contenidos[seleccion];
  const redVisible = redes.includes(vistaRed) ? vistaRed : redes[0];
  const media = contenido.archivos[imagenActual] || contenido.archivos[0];
  const nombreVisible = negocio.trim() || "Tu emprendimiento";
  const usuarioVisible = nombreVisible.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "tu_emprendimiento";

  function actualizarContenido(cambios) {
    setContenidos((actuales) => actuales.map((item, i) => i === seleccion ? { ...item, ...cambios } : item));
  }
  function revocar(archivos) {
    archivos.forEach(({ url }) => { URL.revokeObjectURL(url); urlsTemporales.current.delete(url); });
  }
  function cambiarTipo(tipo) {
    if (tipo === contenido.tipo) return;
    revocar(contenido.archivos);
    actualizarContenido({ tipo, formato: TIPOS[tipo].formatos[0], archivos: [] });
    setImagenActual(0); setMensajeArchivo("");
  }
  function alternarRed(red) {
    if (redes.includes(red)) {
      if (redes.length === 1) return;
      const nuevas = redes.filter((r) => r !== red);
      setRedes(nuevas);
      if (vistaRed === red) setVistaRed(nuevas[0]);
    } else {
      setRedes((actuales) => ["instagram", "facebook"].filter((r) => r === red || actuales.includes(r)));
      setVistaRed(red);
    }
  }
  async function elegirArchivo(evento) {
    const candidatos = Array.from(evento.target.files || []);
    evento.target.value = "";
    if (!candidatos.length) return;
    const esReel = contenido.tipo === "reel";
    const validos = candidatos.filter((archivo) => {
      const tipoValido = esReel ? archivo.type === "video/mp4" || /\.mp4$/i.test(archivo.name) : ["image/jpeg", "image/png", "image/webp"].includes(archivo.type);
      return tipoValido && archivo.size > 0 && archivo.size <= (esReel ? 100 : 20) * 1024 * 1024;
    });
    setMensajeArchivo(validos.length !== candidatos.length ? esReel ? "Seleccioná videos MP4 de hasta 100 MB, hasta 90 segundos, 1080x1920 como máximo." : "Seleccioná imágenes JPG, PNG o WebP de hasta 20 MB." : "");
    if (!validos.length) return;
    if (esReel) {
      for (const archivo of validos) {
        const meta = await new Promise((resolver) => {
          const url = URL.createObjectURL(archivo);
          const v = document.createElement("video");
          v.preload = "metadata";
          v.onloadedmetadata = () => { URL.revokeObjectURL(url); resolver({ w: v.videoWidth || 0, h: v.videoHeight || 0, duracion: v.duration || 0 }); };
          v.onerror = () => { URL.revokeObjectURL(url); resolver({ w: 0, h: 0, duracion: 0 }); };
          v.src = url;
        });
        if (meta.duracion > 90) { setMensajeArchivo(`El video ${archivo.name} dura ${Math.round(meta.duracion)} segundos. Subí una versión de hasta 90 segundos.`); return; }
        if (meta.w && meta.h && (meta.w > 1080 || meta.h > 1920)) { setMensajeArchivo(`El video ${archivo.name} es ${meta.w}x${meta.h}. Exportalo en 1080x1920 como máximo.`); return; }
        if (meta.w && meta.h && Math.abs((meta.w / meta.h) - 0.5625) / 0.5625 > 0.03) { setMensajeArchivo(`El video ${archivo.name} no es 9:16. Recortalo a esa proporción y volvé a subirlo.`); return; }
      }
    }
    if (!esReel) {
      const esperado = contenido.formato === "1:1" ? 1 : 0.8;
      for (const archivo of validos) {
        const meta = await new Promise((resolver) => {
          const url = URL.createObjectURL(archivo);
          const img = new Image();
          img.onload = () => { URL.revokeObjectURL(url); resolver({ w: img.naturalWidth || 0, h: img.naturalHeight || 0 }); };
          img.onerror = () => { URL.revokeObjectURL(url); resolver({ w: 0, h: 0 }); };
          img.src = url;
        });
        if (meta.w && meta.h && Math.abs((meta.w / meta.h) - esperado) > 0.02) {
          setMensajeArchivo(`La imagen ${archivo.name} es ${meta.w}x${meta.h} y no es ${contenido.formato}. Recortala a ${contenido.formato} y volvé a subirla.`);
          return;
        }
      }
    }
    const esCarrusel = contenido.tipo === "carrusel";
    const anteriores = esCarrusel ? contenido.archivos : [];
    const disponibles = (esCarrusel ? 10 : 1) - anteriores.length;
    if (!disponibles) { setMensajeArchivo("El carrusel admite diez imágenes como máximo."); return; }
    if (esCarrusel && validos.length > disponibles) setMensajeArchivo("Se permiten hasta diez imágenes por carrusel.");
    const nuevos = validos.slice(0, disponibles).map((archivo) => {
      const url = URL.createObjectURL(archivo);
      urlsTemporales.current.add(url);
      return { url, nombre: archivo.name };
    });
    if (!esCarrusel) revocar(contenido.archivos);
    actualizarContenido({ archivos: [...anteriores, ...nuevos] });
    setImagenActual(0);
  }
  function quitarArchivo(indice) {
    const archivo = contenido.archivos[indice];
    if (!archivo) return;
    revocar([archivo]);
    actualizarContenido({ archivos: contenido.archivos.filter((_, i) => i !== indice) });
    setImagenActual(0);
  }
  function elegirLogo(evento) {
    const archivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!archivo) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(archivo.type)) {
      setMensajeLogo("Seleccioná un logo JPG, PNG o WebP.");
      return;
    }
    if (archivo.size > 2 * 1024 * 1024) {
      setMensajeLogo("El logo no puede superar 2 MB.");
      return;
    }
    if (logoUrl) URL.revokeObjectURL(logoUrl);
    const url = URL.createObjectURL(archivo);
    urlsTemporales.current.add(url);
    setLogoUrl(url);
    setMensajeLogo("");
  }

  function quitarLogo() {
    if (logoUrl) URL.revokeObjectURL(logoUrl);
    setLogoUrl("");
    setMensajeLogo("");
  }

  async function elegirHistoria(evento, indice) {
    const archivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!archivo) return;
    const esVideo = archivo.type === "video/mp4";
    const esImagen = ["image/jpeg", "image/png", "image/webp"].includes(archivo.type);
    if (!esVideo && !esImagen) {
      setMensajeHistoria("Seleccioná una imagen JPG, PNG o WebP, o un video MP4.");
      return;
    }
    if (archivo.size > (esVideo ? 100 : 20) * 1024 * 1024) {
      setMensajeHistoria(esVideo ? "El video no puede superar 100 MB." : "La imagen no puede superar 20 MB.");
      return;
    }
    const url = URL.createObjectURL(archivo);
    let duracion = 0;
    const meta = await new Promise((resolver) => {
      if (esVideo) {
        const v = document.createElement("video");
        v.preload = "metadata";
        v.onloadedmetadata = () => resolver({ w: v.videoWidth || 0, h: v.videoHeight || 0, duracion: v.duration || 0 });
        v.onerror = () => resolver({ w: 0, h: 0, duracion: 0 });
        v.src = url;
      } else {
        const img = new Image();
        img.onload = () => resolver({ w: img.naturalWidth || 0, h: img.naturalHeight || 0, duracion: 0 });
        img.onerror = () => resolver({ w: 0, h: 0, duracion: 0 });
        img.src = url;
      }
    });
    duracion = meta.duracion;
    if (esVideo && duracion > 60) {
      URL.revokeObjectURL(url);
      setMensajeHistoria(`El video dura ${Math.round(duracion)} segundos. Instagram corta las historias a los 60 segundos.`);
      return;
    }
    if (meta.w && meta.h && Math.abs((meta.w / meta.h) - 0.5625) / 0.5625 > 0.03) {
      URL.revokeObjectURL(url);
      setMensajeHistoria(`Ese archivo es ${meta.w}x${meta.h} y no es 9:16. Recortalo a 9:16 y volvé a subirlo.`);
      return;
    }
    urlsTemporales.current.add(url);
    setHistorias((actuales) => actuales.map((h, i) => {
      if (i !== indice) return h;
      if (h.url) URL.revokeObjectURL(h.url);
      return { ...h, url, tipo: esVideo ? "video" : "imagen", duracion };
    }));
    setHistoriaSel(indice);
    setMensajeHistoria("");
  }

  function quitarHistoria(indice) {
    setHistorias((actuales) => actuales.map((h, i) => {
      if (i !== indice) return h;
      if (h.url) URL.revokeObjectURL(h.url);
      return { ...h, url: "", tipo: "", duracion: 0 };
    }));
  }

  function actualizarLinkHistoria(valor) {
    setHistorias((actuales) => actuales.map((h, i) => i === historiaSel ? { ...h, link: valor } : h));
    if (!valor.trim()) { setMensajeHistoria(""); return; }
    const ok = /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(valor.trim());
    setMensajeHistoria(ok ? "" : "Revisá el link: tiene que ser una dirección válida, por ejemplo www.tunegocio.com.ar");
  }

  function abrirRegistro(modo = "registro") {
    setErrorRegistro(""); setCodigo(""); setPasoRegistro("email"); setModoAcceso(modo); setTurnstileToken(""); setModalRegistro(true);
  }
  useEffect(() => {
    const modoSolicitado = new URLSearchParams(location.search).get("acceso");
    if (modoSolicitado === "ingreso" || modoSolicitado === "registro") abrirRegistro(modoSolicitado);
  }, [location.search]);
  useEffect(() => {
    if (location.state?.scrollTo === "precios") {
      requestAnimationFrame(() => document.getElementById("precios")?.scrollIntoView({ behavior: "smooth" }));
    }
  }, [location.state]);

  const formularioCompleto =
    modoAcceso === "registro" &&
    nombreRegistro.trim().length >= 2 &&
    emprendimientoRegistro.trim().length > 0 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) &&
    email.trim() === repetirEmail.trim() &&
    /^\+?[0-9]{8,17}$/.test(whatsappRegistro.trim());

  // Fetch turnstile key solo cuando el usuario activa el check manual
  useEffect(() => {
    if (!modalRegistro || modoAcceso !== "registro" || turnstileKey) return;
    // Precarga lazy cuando abre modal, no bloquea
    let vivo = true;
    fetch("/api/servicios/publicaciones/plan", { credentials: "same-origin", cache: "no-store" })
      .then(r => r.json()).then(d => { if (vivo) setTurnstileKey(d.turnstileSiteKey || ""); })
      .catch(() => { if (vivo) setTurnstileKey(""); });
    return () => { vivo = false; };
  }, [modalRegistro, modoAcceso, turnstileKey]);

  const perfilRegistro = () => ({
    nombre: nombreRegistro.trim(), emprendimiento: emprendimientoRegistro.trim(), whatsapp: whatsappRegistro.trim(),
    pais: paisRegistro, web: webRegistro.trim(),
  });

  async function enviarCodigo(evento) {
    evento.preventDefault();
    const correo = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) { setErrorRegistro("Ingresá un correo electrónico válido."); return; }
    if (modoAcceso === "registro") {
      if (correo !== repetirEmail.trim().toLowerCase()) { setErrorRegistro("Los correos no coinciden."); return; }
      if (nombreRegistro.trim().length < 2 || !emprendimientoRegistro.trim() || emprendimientoRegistro.trim().length > 120 || !/^\+?[0-9]{8,17}$/.test(whatsappRegistro.trim()) ||
          !PAISES_REGISTRO.includes(paisRegistro) || webRegistro.trim().length > 300) {
        setErrorRegistro("Completa tu nombre, emprendimiento, WhatsApp y país correctamente."); return;
      }
      if (!ACCESO_SIN_VERIFICACION && !turnstileToken) { setErrorRegistro("Marca el check de verificación y completá el desafío de seguridad."); return; }
    }
    if (ACCESO_SIN_VERIFICACION && modoAcceso === "registro") {
      setEsperandoRegistro(true); setErrorRegistro("");
      try {
        const respuesta = await fetch(API_VERIFICAR_CODIGO, {
          method: "POST", headers: { "Content-Type": "application/json" },
          credentials: "same-origin", cache: "no-store",
          body: JSON.stringify({ email: correo, codigo: "000000", modo: modoAcceso, perfil: perfilRegistro(), sinVerificacion: true }),
        });
        const datos = await respuesta.json().catch(() => ({}));
        if (!respuesta.ok || datos.ok !== true) throw new Error(datos.error || "No se pudo crear la cuenta.");
        setModalRegistro(false); navigate(RUTA_PANEL); return;
      } catch (error) {
        setErrorRegistro(error.message || "No se pudo crear la cuenta.");
      } finally { setEsperandoRegistro(false); }
      return;
    }
    setEsperandoRegistro(true); setErrorRegistro("");
    try {
      const respuesta = await fetch(API_SOLICITAR_CODIGO, {
        method: "POST", headers: { "Content-Type": "application/json" },
        credentials: "same-origin", cache: "no-store",
        body: JSON.stringify({ email: correo, modo: modoAcceso,
          ...(modoAcceso === "registro" ? { perfil: perfilRegistro(), turnstileToken } : {}) }),
      });
      const tipoRespuesta = respuesta.headers.get("content-type") || "";
      if (!tipoRespuesta.includes("application/json")) throw new Error(`La API devolvió una página (HTTP ${respuesta.status}).`);
      const datos = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok || datos.ok !== true) throw new Error(datos.error || `No fue posible enviar el código (HTTP ${respuesta.status}).`);
      setEmail(correo); setPasoRegistro("codigo"); setCodigo("");
    } catch (error) {
      setErrorRegistro(error.message || "No fue posible enviar el código.");
      if (modoAcceso === "registro") { setTurnstileToken(""); setTurnstileRevision(v => v + 1); }
    } finally { setEsperandoRegistro(false); }
  }

  async function verificarCodigo(evento) {
    evento.preventDefault();
    if (!/^\d{6}$/.test(codigo)) { setErrorRegistro("Ingresá los seis dígitos."); return; }
    setEsperandoRegistro(true); setErrorRegistro("");
    try {
      const respuesta = await fetch(API_VERIFICAR_CODIGO, {
        method: "POST", headers: { "Content-Type": "application/json" },
        credentials: "same-origin", cache: "no-store",
        body: JSON.stringify({ email, codigo, modo: modoAcceso, ...(modoAcceso === "registro" ? { perfil: perfilRegistro() } : {}) }),
      });
      const tipo = respuesta.headers.get("content-type") || "";
      if (!tipo.includes("application/json")) throw new Error(`El servidor devolvió una página (HTTP ${respuesta.status}).`);
      const datos = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok || datos.ok !== true) throw new Error(datos.error || `No se pudo verificar el código (HTTP ${respuesta.status}).`);
      setModalRegistro(false); navigate(RUTA_PANEL);
    } catch (error) {
      setErrorRegistro(error.message || "No se pudo verificar el código.");
    } finally { setEsperandoRegistro(false); }
  }

  const textoVistaPrevia = (
    <div className="px-3 py-3">
      <p className="whitespace-pre-wrap break-words text-sm font-normal leading-5 text-tinta-suave">
        {contenido.copy.trim() || "Acá vas a ver la idea de tu publicación."}
      </p>
      {(redVisible === "instagram" ? contenido.ctaInstagram : contenido.ctaFacebook).trim() && (
        <p className="mt-2 text-sm font-medium text-tinta">{redVisible === "instagram" ? contenido.ctaInstagram : contenido.ctaFacebook}</p>
      )}
      {redVisible === "facebook" && contenido.urlFacebook.trim() && (
        <p className="mt-1 break-all text-sm text-azul underline underline-offset-2">{contenido.urlFacebook}</p>
      )}
      {contenido.hashtags.trim() && <p className="mt-2 break-words text-sm text-azul">{contenido.hashtags}</p>}
    </div>
  );

  function botonesAcceso(variante = "default") {
    if (variante === "hero") {
      return <div className="flex flex-nowrap items-center gap-3">
        <button type="button" onClick={() => abrirRegistro("registro")} className="inline-flex min-h-11 min-w-0 flex-[1.4] items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-azul px-2 py-3 text-[15px] font-medium text-white transition-all hover:bg-azul-hover hover:-translate-y-px">
          Probar 7 días gratis <ArrowRight size={16} />
        </button>
        <button type="button" onClick={() => abrirRegistro("ingreso")} className="inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-borde bg-white px-2 py-3 text-[15px] font-medium text-tinta transition hover:bg-slate-50">
          <UserRound size={16} /> Iniciar sesión
        </button>
      </div>;
    }
    return <div className="flex flex-wrap items-center gap-2.5">
      <button type="button" onClick={() => abrirRegistro("registro")} className={`${BOTON} bg-azul text-white hover:bg-azul-hover hover:-translate-y-px`}>
        <UserRoundPlus size={15} /> Registrarme
      </button>
      <button type="button" onClick={() => abrirRegistro("ingreso")} className={`${BOTON} border border-borde bg-white text-tinta hover:bg-slate-50`}>
        <UserRound size={15} /> Iniciar sesión
      </button>
    </div>;
  }

  return (
    <main className="min-h-screen w-full max-w-full overflow-x-clip bg-white font-normal text-tinta" style={{ fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif' }}>
      {/* HERO PREMIUM FINTECH */}
      <section className="relative overflow-hidden bg-white">
        <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="grid min-w-0 items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12">
            <div className="max-w-3xl">

              <h1 className="max-w-3xl text-[38px] font-medium leading-[1.05] tracking-tight sm:text-[56px]">
                ¿Tenés el contenido pero <span className="text-naranja-texto">nunca llegás a publicarlo?</span>
              </h1>

              <div className="mt-5 max-w-2xl space-y-3 text-[15px] font-normal leading-6 text-tinta-suave">
                <p>Con Redes en Piloto subís una semana completa en una sola carga: <strong className="font-medium text-tinta">4 contenidos para el feed y 3 historias de Instagram</strong>. Elegís día y horario, lo revisamos y se publica solo en tu Facebook, tu Instagram o en ambas.</p>
                <p className="font-medium text-hoja-texto">La primera semana es gratis. Probás el servicio completo, sin pagar.</p>
              </div>

              <div className="mt-8">
                {botonesAcceso("hero")}
                <p className="mt-3 flex items-center gap-1.5 text-xs text-tinta-apagado"><ShieldCheck size={14} className="text-exito" /> Prueba gratuita de 7 días · Sin tarjeta · Sin compromiso</p>
              </div>
            </div>

            {/* CARD PRUEBA GRATUITA RESALTADA - FINTECH PREMIUM */}
            <div className="relative">
              <div className="relative rounded-md border-2 border-azul bg-white p-6 sm:p-7">
                <div className="mb-4 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-azul px-2.5 py-1 text-[11px] font-medium tracking-wide text-white"><Zap size={12} /> PRUEBA GRATUITA</span>
                  <span className="text-xs font-medium text-hoja-texto">Sin tarjeta</span>
                </div>
                <h3 className="text-lg font-medium leading-tight">Tu primera semana, gratis</h3>
                <p className="mt-2 text-sm leading-6 text-tinta-suave">Probás una semana completa: Solo Facebook, 4 contenidos. Solo Instagram, 4 contenidos y 3 historias. Dúo, los mismos 4 contenidos en ambas redes y 3 historias.</p>
                
                <div className="mt-5 space-y-3">
                  <div className="flex items-center gap-3 rounded-md border border-borde bg-crema-suave px-3 py-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-md bg-white"><Clock size={16} className="text-azul" /></div>
                    <div><p className="text-xs font-medium">Una sola carga</p><p className="text-sm font-medium text-azul">Programás toda la semana</p></div>
                  </div>
                  <div className="flex items-center gap-3 rounded-md border border-borde bg-crema-suave px-3 py-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-md bg-white"><TrendingUp size={16} className="text-exito" /></div>
                    <div><p className="text-xs font-medium">Se publica solo</p><p className="text-sm font-medium text-tinta">En el día y horario que elegís</p></div>
                  </div>
                </div>

                <div className="mt-6 flex gap-2">
                  <button type="button" onClick={() => abrirRegistro("registro")} className="flex-1 rounded-md bg-azul py-3 text-sm font-medium text-white hover:bg-azul-hover">Probar 7 días gratis</button>
                </div>
                <p className="mt-3 text-center text-[11px] leading-4 text-tinta-apagado">No pedimos tarjeta. Si no seguís, no se cobra nada.</p>
              </div>
            </div>
          </div>
        </div>
                <div className="bg-[#FFE3C2]">
          <div className="mx-auto grid max-w-6xl gap-3 px-4 py-6 sm:grid-cols-2 sm:px-6">
                  <div className="flex items-center gap-2.5 text-[15px] text-tinta"><div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white/70"><MousePointerClick size={16} className="text-naranja-texto" /></div> Sin apps complicadas</div>
                  <div className="flex items-center gap-2.5 text-[15px] text-tinta"><div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white/70"><Zap size={16} className="text-naranja-texto" /></div> Sin curva de aprendizaje</div>
                  <div className="flex items-center gap-2.5 text-[15px] text-tinta"><div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white/70"><Images size={16} className="text-naranja-texto" /></div> Imágenes, carruseles y Reels</div>
                  <div className="flex items-center gap-2.5 text-[15px] text-tinta"><div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white/70"><Eye size={16} className="text-naranja-texto" /></div> Vista previa real</div>
                </div>
            <div className="mx-auto max-w-6xl px-4 pb-6 sm:px-6">
              <div className="border-t border-white/60 pt-4">
                <p className="text-center text-[16px] font-medium leading-6 text-tinta">Hecho en Argentina, pensado para emprendedores, comerciantes y pymes de toda Latinoamérica.</p>
                <p className="mt-4 text-[15px] font-medium text-tinta">¿Para quién es ideal?</p>
                <p className="mt-1 text-[15px] leading-6 text-tinta">Si tenés un negocio y publicás cuando te acordás, o pasás horas subiendo contenido uno por uno, esto es para vos. Cargás tu semana completa en una sola vez, elegís día y horario, y tu contenido se publica solo. Vos seguís atendiendo tu negocio.</p>
              </div>
            </div>
        </div>
      </section>

      {/* COMO FUNCIONA */}
      <section className="bg-white px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-[22px] font-medium tracking-tight sm:text-[28px]">Cómo funciona</h2>
          <p className="mt-2 max-w-2xl text-[15px] leading-6 text-tinta-suave">Una sola carga por semana. Después, tu contenido se publica solo.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-md border border-borde bg-white p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-[13px] font-medium tracking-wide text-azul">PASO 1</p><h3 className="mt-1 text-[16px] font-medium">Subís tu semana</h3></div><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-azulFondo"><CloudUpload size={18} className="text-azul" /></div></div><p className="mt-2 text-[15px] leading-6 text-tinta-suave">4 contenidos para el feed y 3 historias de Instagram, en una sola carga.</p></div>
            <div className="rounded-md border border-borde bg-white p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-[13px] font-medium tracking-wide text-naranja-texto">PASO 2</p><h3 className="mt-1 text-[16px] font-medium">Elegís día y horario</h3></div><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#FFE3C2]"><Clock size={18} className="text-naranja-texto" /></div></div><p className="mt-2 text-[15px] leading-6 text-tinta-suave">Programás cada contenido entre las 8 y las 22 h. Lo revisamos antes de publicar.</p></div>
            <div className="rounded-md border border-borde bg-white p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-[13px] font-medium tracking-wide text-hoja-texto">PASO 3</p><h3 className="mt-1 text-[16px] font-medium">Se publica solo</h3></div><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-hoja-bg"><Send size={18} className="text-hoja-texto" /></div></div><p className="mt-2 text-[15px] leading-6 text-tinta-suave">En tu Facebook, tu Instagram o en ambas. Vos seguís vendiendo.</p></div>
          </div>
        </div>
      </section>

      {/* SECCION CONFIGURADOR */}
      <section className="bg-azulFondo px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6 max-w-3xl">
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-md bg-white border border-borde px-2.5 py-1 text-[11px] font-medium tracking-wide text-tinta-suave"><Sparkles size={12} /> PROBALO ACÁ</div>
            <h2 className="text-2xl font-medium tracking-tight sm:text-3xl">Armá tu semana y mirá cómo se va a ver</h2>
            <p className="mt-2 text-[15px] leading-6 text-tinta-suave">Subí tu material, elegí el formato y mirá al instante cómo se va a ver en Instagram y Facebook. Es el mismo flujo que vas a usar en tu panel privado.</p>
          </div>

          <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_360px] lg:gap-8">
            <div className={`${CAJA} p-5 sm:p-6`}>
              <div className="mb-5 flex flex-nowrap items-center gap-2 border-b border-borde pb-4">
                <span className="shrink-0 text-xs font-medium text-tinta-suave">REDES:</span>
                {["instagram", "facebook"].map((red) => (
                  <button key={red} type="button" onClick={() => alternarRed(red)} className={`inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-1.5 text-xs font-medium transition ${redes.includes(red) ? "border-tinta-suave bg-white text-tinta" : "border-borde bg-white text-tinta-suave hover:bg-slate-50"}`}>
                    <LogoRed red={red} size={16} /> {red === "instagram" ? "Instagram" : "Facebook"} {redes.includes(red) && <Check size={12} />}
                  </button>
                ))}
              </div>

              <div className="mb-4 flex gap-1 rounded-md bg-crema p-1">
                {contenidos.map((_, i) => (
                  <button key={i} type="button" onClick={() => { setSeleccion(i); setImagenActual(0); }} className={`min-w-0 flex-1 rounded-md px-1 py-1.5 text-xs font-medium transition ${seleccion === i ? "border border-tinta-suave bg-white text-tinta" : "border border-transparent text-tinta-suave hover:text-tinta"}`}>Contenido {i + 1}</button>
                ))}
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  {Object.entries(TIPOS).map(([clave, info]) => (
                    <button key={clave} type="button" onClick={() => cambiarTipo(clave)} className={`flex flex-col items-center gap-1.5 rounded-md border px-2 py-3 text-xs font-medium transition ${contenido.tipo === clave ? "border-tinta-suave bg-white text-tinta" : "border-borde bg-white text-tinta-suave hover:border-slate-300"}`}>
                      <info.icono size={18} /> {info.nombre}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium text-tinta">Formato</label>
                  <div className="flex gap-2">
                    {TIPOS[contenido.tipo].formatos.map((fmt) => (
                      <button key={fmt} type="button" onClick={() => actualizarContenido({ formato: fmt })} className={`rounded-md border px-3 py-1.5 text-xs font-medium ${contenido.formato === fmt ? "border-tinta-suave bg-white text-tinta" : "border-borde bg-white text-tinta-suave"}`}>{fmt}</button>
                    ))}
                  </div>
                </div>

                <Campo etiqueta="Nombre de tu emprendimiento y logo">
                  <input className={CAMPO} style={{ paddingTop: 8, paddingBottom: 8 }} value={negocio} onChange={(e) => setNegocio(e.target.value)} placeholder="Ej.: Café Central" maxLength={60} />
                
                  <div className="mt-3 flex items-center gap-3">
                    {logoUrl ? <img src={logoUrl} alt="Logo de tu emprendimiento" className="h-9 w-9 shrink-0 rounded-full border border-borde object-cover" /> : <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-hoja-bg text-[15px] font-medium text-hoja-texto">{nombreVisible.charAt(0).toUpperCase()}</div>}
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-azul px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-azul-hover">
                      <CloudUpload size={12} /> {logoUrl ? "Cambiar logo" : "Subir logo"}
                      <input type="file" className="hidden" accept="image/jpeg,image/png,image/webp" onChange={elegirLogo} />
                    </label>
                    {logoUrl && <button type="button" onClick={quitarLogo} className="text-xs font-medium text-tinta-suave underline">Quitar</button>}
                  </div>
                  <p className="mt-2 text-xs leading-5 text-tinta-apagado">JPG, PNG o WebP, hasta 2 MB. Al registrarte lo subís de nuevo en Datos personales de tu panel.</p>
                  {mensajeLogo && <p className="mt-1 text-xs text-amber-700">{mensajeLogo}</p>}
                </Campo>


                <div className="rounded-md border border-dashed border-borde bg-crema-suave/60 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-medium">Archivos {contenido.tipo === "carrusel" ? `(${contenido.archivos.length}/10)` : "(1 máximo)"}</span>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-azul px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-azul-hover">
                      <CloudUpload size={12} /> Subir <input type="file" className="hidden" accept={contenido.tipo === "reel" ? "video/mp4" : "image/jpeg,image/png,image/webp"} multiple={contenido.tipo === "carrusel"} onChange={elegirArchivo} />
                    </label>
                  </div>
                  {contenido.archivos.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {contenido.archivos.map((a, idx) => (
                        <div key={idx} className="group relative rounded-md border border-borde bg-white p-1">
                          {contenido.tipo === "reel" ? <><video src={a.url} className="h-12 w-12 object-cover rounded-md" muted playsInline preload="auto" onLoadedMetadata={(e) => { e.currentTarget.currentTime = 0.1; }} /><span className="absolute bottom-1 left-1 rounded-md bg-black/65 px-1 py-px text-[9px] font-medium text-white">Video</span></> : <img src={a.url} alt={a.nombre} className="h-12 w-12 object-cover rounded-md" />}
                          <button type="button" onClick={() => quitarArchivo(idx)} className="absolute -right-1 -top-1 rounded-full bg-red-600 p-1 text-white"><Trash2 size={10} /></button>
                        </div>
                      ))}
                    </div>
                  ) : <p className="text-xs text-tinta-apagado">Sin archivos aún.</p>}
                  {mensajeArchivo && <p className="mt-2 text-xs text-amber-700">{mensajeArchivo}</p>}
                </div>

                <details className="group rounded-md border border-borde bg-white px-3 py-2">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-medium text-tinta">
                      <span>Copy o texto de la publicación</span>
                      <span className="text-[20px] leading-none text-tinta-suave transition group-open:rotate-180">▾</span>
                    </summary>
                    <div className="mt-3 space-y-3">
                  <textarea className={CAMPO} rows={3} maxLength={1500} value={contenido.copy} onChange={(e) => actualizarContenido({ copy: e.target.value })} placeholder="Escribí el texto que acompañará tu publicación... Usa un tono cercano y claro." />
                
                  <p className="pt-1 text-xs font-medium text-tinta">CTA, URL y hashtags (opcionales)</p>
                  <div className="mt-3 space-y-3">
                    {redes.includes("instagram") && <Campo etiqueta="CTA para Instagram"><input className={`${CAMPO} h-9`} maxLength={100} value={contenido.ctaInstagram} onChange={(e) => actualizarContenido({ ctaInstagram: e.target.value })} placeholder="Enlace en nuestra bio →" /></Campo>}
                    {redes.includes("facebook") && <>
                      <Campo etiqueta="CTA para Facebook"><input className={`${CAMPO} h-9`} maxLength={100} value={contenido.ctaFacebook} onChange={(e) => actualizarContenido({ ctaFacebook: e.target.value })} placeholder="Visitá nuestra tienda online" /></Campo>
                      <Campo etiqueta="URL para Facebook"><input className={`${CAMPO} h-9`} maxLength={500} value={contenido.urlFacebook} onChange={(e) => actualizarContenido({ urlFacebook: e.target.value })} placeholder="ej: www.minegocio.com.ar" /></Campo>
                    </>}
                    <Campo etiqueta="Hashtags estratégicos"><input className={`${CAMPO} h-9`} maxLength={240} value={contenido.hashtags} onChange={(e) => actualizarContenido({ hashtags: e.target.value })} placeholder="ej: #emprendedores #marketing #ventas" /></Campo>
                  </div>
                </div>
                    </details>
                              </div>
            </div>

            <aside className={`${CAJA} lg:row-span-2 lg:sticky lg:top-20`} aria-label="Vista previa demostrativa">
              <div className="mb-3 flex items-center justify-between border-b border-borde pb-3">
                <h3 className="text-sm font-medium flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-exito animate-pulse" /> Vista previa en vivo</h3>
                <span className="rounded-md bg-crema-suave px-2 py-0.5 text-[11px] font-medium text-tinta-apagado">Contenido {seleccion + 1} de 4</span>
              </div>
              <div className="mb-3 flex gap-2" role="group" aria-label="Ver publicación por red">
                {redes.map((red) => (
                  <button key={red} type="button" aria-pressed={redVisible === red} onClick={() => setVistaRed(red)} className={`flex min-h-9 flex-1 items-center justify-center gap-2 rounded-md border px-2 py-1 text-xs font-medium transition ${redVisible === red ? "border-tinta-suave bg-white text-tinta" : "border-borde text-tinta-suave"}`}>
                    <LogoRed red={red} size={19} /> {red === "instagram" ? "Instagram" : "Facebook"}
                  </button>
                ))}
              </div>
              <div className="overflow-hidden rounded-md border border-borde bg-white">
                <div className="flex items-center gap-2 px-3 py-3">
                  {logoUrl ? <img src={logoUrl} alt="" className="h-9 w-9 shrink-0 rounded-full border border-borde object-cover" /> : <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-hoja-bg text-sm font-medium text-hoja-texto">{nombreVisible.charAt(0).toUpperCase()}</div>}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-tinta">{redVisible === "instagram" ? usuarioVisible : nombreVisible}</p>
                    <p className="text-[11px] font-normal text-tinta-apagado">{redVisible === "instagram" ? "Publicación de Instagram" : "Página de Facebook · Público"}</p>
                  </div>
                  <MoreHorizontal size={19} className="text-tinta-apagado" />
                </div>
                {redVisible === "facebook" && textoVistaPrevia}
                <div className="bg-crema px-3 py-3">
                  <div className={`relative mx-auto overflow-hidden rounded-md border-2 border-dashed border-tinta-apagado bg-slate-100 ${contenido.formato === "9:16" ? "w-full max-w-[225px]" : "w-full max-w-[300px]"}`} style={{ aspectRatio: contenido.formato.replace(":", " / ") }}>
                    {media ? (
                      contenido.tipo === "reel" ? <video key={media.url} src={media.url} controls playsInline preload="metadata" className="h-full w-full object-contain" /> : <img src={media.url} alt={`Imagen ${imagenActual + 1}`} className="h-full w-full object-contain" />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center text-tinta-apagado">
                        <FileImage size={28} strokeWidth={1.5} />
                        <p className="text-xs leading-5">Elegí {contenido.tipo === "reel" ? "un video" : "imágenes"} para ver tu publicación</p>
                      </div>
                    )}
                    {contenido.tipo === "carrusel" && contenido.archivos.length > 1 && <>
                      <button type="button" aria-label="Anterior" onClick={() => setImagenActual((i) => (i - 1 + contenido.archivos.length) % contenido.archivos.length)} className="absolute left-1.5 top-1/2 -translate-y-1/2 rounded-md bg-white/90 p-1.5 text-tinta"><ChevronLeft size={16} /></button>
                      <button type="button" aria-label="Siguiente" onClick={() => setImagenActual((i) => (i + 1) % contenido.archivos.length)} className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md bg-white/90 p-1.5 text-tinta"><ChevronRight size={16} /></button>
                      <span className="absolute right-1.5 top-1.5 rounded-md bg-black/65 px-2 py-1 text-[10px] text-white">{imagenActual + 1}/{contenido.archivos.length}</span>
                    </>}
                  </div>
                </div>
                {redVisible === "instagram" ? (
                  <div className="flex items-center gap-3 px-3 pt-3 text-tinta"><Heart size={19} /><MessageCircle size={19} /><Send size={19} /></div>
                ) : (
                  <div className="flex items-center justify-around border-b border-borde px-3 py-2 text-xs text-tinta-apagado"><span className="inline-flex items-center gap-1"><ThumbsUp size={15} /> Me gusta</span><span className="inline-flex items-center gap-1"><MessageCircle size={15} /> Comentar</span><span className="inline-flex items-center gap-1"><Send size={15} /> Compartir</span></div>
                )}
                {redVisible === "instagram" && textoVistaPrevia}
              </div>
              <p className="mt-2.5 flex items-center gap-1 text-[11px] leading-4 text-tinta-apagado"><ShieldCheck size={12} /> Simulación orientativa, apariencia final puede variar según la red.</p>
            </aside>
            <div className="lg:col-start-1">
              {redes.includes("instagram") ? (
                  <div className="rounded-md border border-borde bg-white p-4">
                    <h3 className="text-[16px] font-medium text-tinta">También incluye 3 historias de Instagram</h3>
                    <p className="mt-1 text-xs leading-5 text-tinta-suave">Imagen o video vertical 9:16, video de hasta 60 segundos. Es una demostración interactiva: en tu panel elegís día y horario de cada historia y ves su vista previa real.</p>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {historias.map((h, i) => (
                        <div key={i} onClick={() => setHistoriaSel(i)} className={`relative cursor-pointer overflow-hidden rounded-md border bg-white ${historiaSel === i ? "border-tinta-suave" : "border-borde"}`} style={{ aspectRatio: "9 / 16" }}>
                          {h.url ? (
                            <>
                              {h.tipo === "video" ? <><video src={h.url} className="h-full w-full object-cover" playsInline preload="auto" onLoadedMetadata={(e) => { e.currentTarget.currentTime = 0.1; }} onClick={(e) => { setHistoriaSel(i); if (e.currentTarget.paused) e.currentTarget.play(); else e.currentTarget.pause(); }} /><span className="absolute left-1 top-1 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-medium text-white">Video{h.duracion ? ` · ${Math.round(h.duracion)} s` : ""}</span></> : <img src={h.url} alt={`Historia ${i + 1}`} className="h-full w-full object-cover" />}
                              <button type="button" onClick={() => setHistoriaSel(i)} className="absolute inset-x-0 bottom-0 bg-black/60 px-1 py-1 text-[11px] font-medium text-white">Historia {i + 1}</button>
                              <button type="button" onClick={() => quitarHistoria(i)} aria-label={`Quitar historia ${i + 1}`} className="absolute right-1 top-1 rounded-full bg-red-600 p-1 text-white"><Trash2 size={10} /></button>
                            </>
                          ) : (
                            <label className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1 px-1 text-center text-tinta-apagado">
                              <CloudUpload size={18} />
                              <span className="text-[11px] font-medium leading-4">Historia {i + 1}</span>
                              <span className="text-[10px] leading-3">Subir 9:16</span>
                              <input type="file" className="hidden" accept="image/jpeg,image/png,image/webp,video/mp4" onChange={(e) => elegirHistoria(e, i)} />
                            </label>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="mt-3">
                      <Campo etiqueta={`Link para la historia ${historiaSel + 1} (opcional)`}>
                        <input className={CAMPO} maxLength={500} value={historias[historiaSel].link} onChange={(e) => actualizarLinkHistoria(e.target.value)} placeholder="ej: www.tunegocio.com.ar" />
                      </Campo>
                      <p className="mt-2 text-xs leading-5 text-tinta-suave">Si agregás un link, te avisamos en el horario elegido para que publiques esa historia con el sticker. Las historias sin link se publican automáticamente.</p>
                      {mensajeHistoria && <p className="mt-1 text-xs text-amber-700">{mensajeHistoria}</p>}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-md bg-hoja-bg px-4 py-3 text-xs leading-5 text-hoja-texto">Las 3 historias semanales están incluidas en Solo Instagram y Dúo.</div>
                )}
            </div>
          </div>

          </div>
      </section>

      <section className="bg-white px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto max-w-6xl">
          {/* PRECIOS */}
          <div id="precios" className="scroll-mt-24 overflow-hidden rounded-md border border-borde bg-white">
            <div className="bg-azul-ink px-6 py-8 text-white sm:px-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="mb-2 inline-flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-medium tracking-wide"><Lock size={12} /> SIN COBROS AUTOMÁTICOS</div>
                  <h3 className="text-2xl font-medium tracking-tight">Empezá gratis, seguí cuando veas resultados</h3>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">7 días de prueba con hasta 8 publicaciones. Después, seguís solo si te genera valor. Planes semanales flexibles, sin ataduras.</p>
                </div>
                <div className="flex shrink-0 items-baseline gap-2 rounded-md bg-white px-4 py-2.5">
                  <p className="text-xs font-medium text-tinta-apagado">PRUEBA GRATIS</p>
                  <p className="text-2xl font-medium text-azul">$0</p>
                  <p className="text-[11px] text-tinta-suave">7 días</p>
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-8">
              <h4 className="text-sm font-medium text-tinta">Planes semanales después de la prueba</h4>
              <p className="mt-1 text-xs text-tinta-apagado">Precios transparentes en pesos argentinos. Facturación semanal, cancelá cuando quieras.</p>
              
              <div className="mt-6 -mx-6 grid sm:-mx-8 sm:grid-cols-2">
                {/* Plan 1 red */}
                <div className="relative border-t border-borde px-6 py-5 sm:px-8">
                  <div className="block">
                    <div>
                      <p className="text-sm font-medium text-tinta">Solo Facebook o Solo Instagram</p>
                      <p className="mt-1 text-xs text-tinta-suave">Elegís una red para empezar enfocado</p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        <span className="block text-xs text-tinta-suave">Solo Facebook: 4 publicaciones</span>
                        <span className="block text-xs text-tinta-suave">Solo Instagram: 4 publicaciones + 3 historias</span>
                      </div>
                    </div>
                    <div className="mt-4 text-left">
                      <p className="text-2xl font-medium text-azul">$5.990<span className="text-sm font-normal text-tinta-suave">/semana</span></p><p className="text-xs text-tinta-suave my-1">o</p><p className="text-2xl font-medium text-azul">$5<span className="text-sm font-normal text-tinta-suave"> USD</span></p>
                    </div>
                  </div>
                </div>

                {/* Plan 2 redes - RECOMENDADO */}
                <div className="group relative border-y-2 border-azul bg-azul-super-claro/40 px-6 py-6 sm:border-l-2 sm:px-8">
                  <div className="absolute -top-3 left-6 rounded-md bg-azul px-2.5 py-1 text-[11px] font-medium text-white sm:left-8">MÁS POPULAR · AHORRÁS $3.990 POR SEMANA</div>
                  <div className="block pt-2">
                    <div>
                      <p className="text-sm font-medium text-tinta">Dúo: Facebook + Instagram</p>
                      <p className="mt-1 text-xs text-tinta-suave">Máximo alcance, mismo esfuerzo</p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        <span className="rounded-md bg-azul-super-claro border border-azul-claro px-2 py-0.5 text-[11px] text-azul">Facebook + Instagram</span>
                        <span className="rounded-md bg-azul-super-claro border border-azul-claro px-2 py-0.5 text-[11px] text-azul">Hasta 8 publicaciones y 3 historias por semana</span>
                      </div>
                    </div>
                    <div className="mt-4 text-left">
                      <p className="text-2xl font-medium text-azul">$7.990<span className="text-sm font-normal text-tinta-suave">/semana</span></p><p className="text-xs text-tinta-suave my-1">o</p><p className="text-2xl font-medium text-azul">$7<span className="text-sm font-normal text-tinta-suave"> USD</span></p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="flex items-center gap-2 text-xs leading-5 text-tinta-suave"><ShieldCheck size={14} className="text-exito" /> Te avisamos por correo antes de que termine tu prueba. Sin cobros ocultos. Activás tu plan solo si querés continuar.</p>
                <div className="w-full shrink-0 sm:w-auto [&>div]:flex-nowrap [&_button]:flex-1 [&_button]:whitespace-nowrap">{botonesAcceso()}</div>
              </div>
            </div>
          </div>

          </div>
      </section>

      <section className="bg-hoja-bg px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto max-w-6xl">
          {/* FAQ */}
          <div id="faq" className="mx-auto max-w-3xl">
            <h2 className="text-center text-2xl font-medium tracking-tight">Preguntas frecuentes</h2>
            <p className="mt-2 text-center text-sm text-tinta-suave">Si tu duda no está acá, escribinos por WhatsApp y te responde una persona.</p>
            <div className="mt-6 space-y-2">
              {[
                { q: "¿Tengo que darles mi contraseña de Instagram o Facebook?", r: "No, nunca. Conectás tu cuenta con el botón oficial de Meta desde tu panel. Nosotros nunca vemos ni guardamos tu contraseña." },
                { q: "¿Qué necesito para empezar?", r: "Solo tu cuenta de Instagram o Facebook conectada, 4 contenidos para el feed (fotos, carruseles o Reels) y elegir día y horario para cada uno. Si tu plan es Solo Instagram o Dúo, sumás 3 historias. Nosotros nos encargamos de publicarlos." },
                { q: "¿Puedo cambiar el día u horario después de enviar mi semana?", r: "Una vez que enviás tu semana, queda en revisión y ya no se puede modificar, porque la estamos preparando para programarla. Por eso, antes de enviarla, el panel te muestra la vista previa de cada contenido con su día y horario para que lo revises tranquilo. Si te equivocaste en algo, escribinos por WhatsApp antes de que la activemos y lo vemos." },
                { q: "¿Qué pasa si Instagram rechaza una publicación?", r: "Te avisamos por correo y en tu panel. El resto de tu semana se publica normal y ese contenido queda pendiente: nos mandás la versión corregida por WhatsApp, por ejemplo el Reel sin la música con copyright, y lo reprogramamos sin costo. No perdés la publicación." },
                { q: "¿Me cobran automáticamente cada semana?", r: "No. Cada semana la contratás vos cuando querés. No hay cobros automáticos ocultos ni suscripción." },
                { q: "¿Puedo cancelar una semana activa?", r: "No hace falta: no hay suscripción ni cobros automáticos. Cada semana la contratás vos cuando querés, y una vez pagada y en curso se completa hasta el final. Si no querés seguir, simplemente no contratás la siguiente." },
                { q: "¿Las historias con link se publican solas?", r: "Las historias sin link se publican solas a la hora programada. Si le ponés un link, te avisamos por correo a esa hora y la subís vos desde tu celular con el sticker de link, porque Instagram no permite automatizarlo. Te lleva menos de un minuto." },
                { q: "¿Qué pasa si mi imagen no tiene la proporción correcta?", r: "El panel te lo marca antes de enviar la semana y te dice el tamaño que subiste y cómo recortarla: 4:5 o 1:1 para el feed y 9:16 para Reels e historias. Así nada se publica cortado." },
                { q: "¿Cómo pago la semana?", r: "Si estás en Argentina, por transferencia en pesos o con PayPal en dólares, como prefieras. Desde cualquier otro país, con PayPal. El pago es por semana y lo hacés vos cuando contratás, nunca se cobra solo." },
                { q: "¿La semana pagada tiene reembolso?", r: "La primera semana es gratuita. Las semanas pagadas no tienen reembolso: el pago reserva tu semana de publicación. Tu semana se publica completa: si algo falla de nuestro lado, lo reprogramamos sin costo." },
              ].map((item, i) => (
                <details key={i} className="group rounded-md border border-borde bg-white px-4 py-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium">
                    {item.q}
                    <span className="text-lg leading-none text-azul transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-sm leading-6 text-tinta-suave">{item.r}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {modalRegistro && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm px-3 py-4" onMouseDown={e => { if (e.target === e.currentTarget) setModalRegistro(false); }}>
          <div role="dialog" aria-modal="true" aria-labelledby="registro-titulo" className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-md bg-white p-5">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2"><div className="flex h-8 w-8 items-center justify-center rounded-md bg-azul-super-claro"><UserRoundPlus size={16} className="text-azul" /></div>
                <h2 id="registro-titulo" className="text-base font-medium">{modoAcceso === "registro" ? "Crea tu cuenta gratis" : "Bienvenido de vuelta"}</h2>
              </div>
              <button type="button" aria-label="Cerrar" onClick={() => setModalRegistro(false)} className="rounded-md p-1.5 text-tinta-apagado hover:bg-slate-100"><X size={17} /></button>
            </div>

            {pasoRegistro === "email" ? <form onSubmit={enviarCodigo} className="space-y-3">
              {modoAcceso === "registro" && <>
                <Campo etiqueta="Nombre y apellido *"><input className={CAMPO_MODAL} required autoComplete="name" maxLength={100} placeholder="Ej.: Juan Pérez" value={nombreRegistro} onChange={e => setNombreRegistro(e.target.value)} /></Campo>
                <Campo etiqueta="Nombre del emprendimiento *"><input className={CAMPO_MODAL} required maxLength={120} autoComplete="organization" value={emprendimientoRegistro} onChange={e => setEmprendimientoRegistro(e.target.value)} placeholder="Ej.: Mi emprendimiento" /></Campo>
              </>}
              <Campo etiqueta="Correo electrónico *"><input className={CAMPO_MODAL} required type="email" autoComplete="email" maxLength={160} value={email} onChange={e => setEmail(e.target.value)} placeholder="tu@email.com" /></Campo>
              {modoAcceso === "registro" && <>
                <Campo etiqueta="Repetir correo electrónico *"><input className={CAMPO_MODAL} required type="email" autoComplete="email" maxLength={160} value={repetirEmail} onChange={e => setRepetirEmail(e.target.value)} placeholder="tu@email.com" /></Campo>
                <Campo etiqueta="WhatsApp *" nota="Solo números; podés incluir el prefijo internacional +."><input className={CAMPO_MODAL} required type="tel" inputMode="tel" maxLength={18} value={whatsappRegistro} onChange={e => setWhatsappRegistro(e.target.value.replace(/[^+0-9]/g, "").replace(/(?!^)\+/g, ""))} placeholder="5493511234567" /></Campo>
                <Campo etiqueta="País *"><select className={CAMPO_MODAL} value={paisRegistro} onChange={e => setPaisRegistro(e.target.value)}>{PAISES_REGISTRO.map(pais => <option key={pais} value={pais}>{pais}</option>)}</select></Campo>
                <Campo etiqueta="Web o enlace principal (opcional)"><input className={CAMPO_MODAL} type="text" maxLength={300} value={webRegistro} onChange={e => setWebRegistro(e.target.value)} placeholder="tusitio.com" /></Campo>
                
                <div>
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-medium"><ShieldCheck size={15} className="text-azul"/> Verificación de seguridad</div>
                  <VerificacionManual sitekey={turnstileKey} onToken={setTurnstileToken} revision={turnstileRevision} habilitado={formularioCompleto} />
                </div>
              </>}
              {errorRegistro && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{errorRegistro}</p>}
              <button type="submit" disabled={esperandoRegistro || (modoAcceso === "registro" && !ACCESO_SIN_VERIFICACION && !turnstileToken)} className={`${BOTON_MODAL} bg-azul text-white hover:bg-azul-hover`}>
                {esperandoRegistro ? "Creando cuenta..." : modoAcceso === "registro" ? (ACCESO_SIN_VERIFICACION ? "Crear cuenta y entrar al panel" : "Crear cuenta") : "Enviar código de acceso"}
              </button>
              <button type="button" className="w-full text-xs font-medium text-tinta underline underline-offset-2" onClick={() => { setErrorRegistro(""); setModoAcceso(v => v === "registro" ? "ingreso" : "registro"); setTurnstileToken(""); }}>
                {modoAcceso === "registro" ? "Ya tengo cuenta · Iniciar sesión" : "Crear una cuenta nueva"}
              </button>
            </form> : <form onSubmit={verificarCodigo} className="space-y-3">
              <p className="text-sm text-tinta-suave">Ingresá el código de seis dígitos enviado a <span className="font-medium text-tinta">{email}</span>.</p>
              <Campo etiqueta="Código de verificación"><input className={`${CAMPO} tracking-widest text-center text-lg`} autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" required maxLength={6} value={codigo} onChange={e => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" /></Campo>
              {errorRegistro && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{errorRegistro}</p>}
              <button type="submit" disabled={esperandoRegistro} className={`${BOTON} w-full bg-azul text-white hover:bg-azul-hover`}>{esperandoRegistro ? "Verificando..." : "Confirmar y entrar a mi panel"}</button>
              <button type="button" onClick={() => { setPasoRegistro("email"); setCodigo(""); setErrorRegistro(""); setTurnstileToken(""); setTurnstileRevision(v => v + 1); }} className="text-xs font-medium text-tinta-suave underline underline-offset-2">Volver</button>
            </form>}
          </div>
        </div>
      )}
    </main>
  );
}
