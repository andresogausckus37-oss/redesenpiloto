import { useState, useEffect } from "react";
const CORREOS_PRUEBA = ["andresogausckus37@gmail.com", "andreshousesitter@gmail.com"];
export default function AdminPanel() {
  const [cargando, setCargando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState("");
  const [clientes, setClientes] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [cargandoClientes, setCargandoClientes] = useState(true);
  useEffect(() => {
    fetch("/api/admin/servicios/clientes", { credentials: "same-origin" })
      .then((r) => r.json())
      .then((d) => { if (d.ok) setClientes(d.clientes || []); })
      .catch(() => {})
      .finally(() => setCargandoClientes(false));
  }, []);
  const clientesFiltrados = clientes.filter((c) => (c.email || "").toLowerCase().includes(busqueda.trim().toLowerCase()));
  const resetear = async () => {
    setCargando(true); setError(""); setResultado(null);
    try {
      const resultados = [];
      for (const correo of CORREOS_PRUEBA) {
        const vista = await fetch("/api/admin/servicios/publicaciones/reset-pruebas", {
          method: "POST", credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ correo, vistaPrevia: true }),
        }).then(r => r.json());
        if (!vista.ok) throw new Error(vista.error || "No se pudo consultar.");
        const total = Object.values(vista.conteo || {}).reduce((a, b) => a + b, 0);
        if (total === 0) { resultados.push({ correo, mensaje: "No hay nada para borrar." }); continue; }
        const res = await fetch("/api/admin/servicios/publicaciones/reset-pruebas", {
          method: "POST", credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ correo, confirmar: "BORRAR TODO" }),
        }).then(r => r.json());
        if (!res.ok) throw new Error(res.error || "No se pudo resetear.");
        resultados.push({ correo, borrados: res.borrados });
      }
      setResultado({ mensaje: "Pruebas borradas. Podes registrar de nuevo con los mismos correos.", resultados });
    } catch (e) { setError(e.message || "No se pudo resetear."); }
    finally { setCargando(false); }
  };
  return (
    <div style={{ maxWidth: 640, margin: "0 auto", padding: 20, fontSize: 13, lineHeight: 1.5, position: "relative" }}>
      <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar por email..." style={{ width: "100%", padding: 8, marginTop: 8 }} />
      <section style={{ padding: "28px 0 0", border: "none", marginTop: 16, position: "relative" }}>
        <h2>Clientes</h2>
        {cargandoClientes ? <p>Cargando clientes...</p> : clientesFiltrados.length === 0 ? <p>Todavia no hay clientes registrados.</p> : clientesFiltrados.map((c) => (
          <div key={c.email} style={{ borderBottom: "1px solid #eee", padding: "12px 0" }}>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>{c.emprendimiento || c.nombre || c.email}</div>
            <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f5f5f5", padding: "4px 0" }}><span style={{ color: "#666" }}>Nombre</span><span>{c.nombre}</span></div>
            <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f5f5f5", padding: "4px 0" }}><span style={{ color: "#666" }}>Email</span><span>{c.email}</span></div>
            <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f5f5f5", padding: "4px 0" }}><span style={{ color: "#666" }}>País</span><span>{c.pais || "País sin cargar"}</span></div>
            {c.creadoEn && <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f5f5f5", padding: "4px 0" }}><span style={{ color: "#666" }}>Registro</span><span>{new Date(c.creadoEn).toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" })}</span></div>}
            <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f5f5f5", padding: "4px 0" }}><span style={{ color: "#666" }}>Redes</span><span>{(c.redes || []).join(", ") || "Sin pedido"}</span></div>
            <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f5f5f5", padding: "4px 0" }}><span style={{ color: "#666" }}>Pedidos</span><span>{c.pedidos}</span></div>
            <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f5f5f5", padding: "4px 0" }}><span style={{ color: "#666" }}>Estado</span><span>{c.estadoActivo ? "Activo" : "Sin semana activa"}</span></div>
            {c.ultimoPago && <div style={{ display: "flex", justifyContent: "space-between", padding: "4px 0" }}><span style={{ color: "#666", whiteSpace: "nowrap", marginRight: 12 }}>Último pago</span><span>${c.ultimoPago.importe} {c.ultimoPago.moneda} - {c.ultimoPago.metodo} - {c.ultimoPago.estado} - Semana {c.ultimoPago.numeroSemana}{c.ultimoPago.redes ? ` - ${(Array.isArray(c.ultimoPago.redes) ? c.ultimoPago.redes.join(', ') : c.ultimoPago.redes)}` : c.ultimoPago.red ? ` - ${c.ultimoPago.red}` : ''}</span></div>}
            <a href="/api/admin/servicios/publicaciones/renovaciones-transferencia" style={{ fontSize: 13 }}>Ver comprobantes</a>
          </div>
        ))}
      </section>
      <section style={{ border: "1px solid #ddd", borderRadius: 8, padding: 16, marginTop: 16 }}>
        <button type="button" onClick={resetear} disabled={cargando} style={{ fontSize: 12, padding: "6px 10px", position: "absolute", top: 0, right: 0, backgroundColor: "#000", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: 600 }}>
          {cargando ? "Reseteando..." : "Resetear prueba"}
        </button>
        {error && <p style={{ color: "red" }}>{error}</p>}
        {resultado && <pre style={{ whiteSpace: "pre-wrap" }}>{JSON.stringify(resultado, null, 2)}</pre>}
      </section>
    </div>
  );
}
