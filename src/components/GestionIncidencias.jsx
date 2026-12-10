import { useState } from "react";
import Swal from "sweetalert2";
import { useIncidencias, useTecnicos } from "../services/useIncidencias.js";
import { incidenciasService } from "../services/incidenciasService.js";
import "../css/GestionIncidencias.css";

const ESTATUS_OPCIONES = ["Todos", "Abierto", "En Proceso"];

export default function GestionIncidencias() {
  const [filterEstatus, setFilterEstatus] = useState("Todos");
  const [search, setSearch] = useState("");
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [modoModal, setModoModal] = useState("");
  const [tecnicoId, setTecnicoId] = useState("");
  const [servicioId, setServicioId] = useState("");
  const [serviciosDisponibles, setServiciosDisponibles] = useState([]);
  const [fechaCita, setFechaCita] = useState("");
  const [horaCita, setHoraCita] = useState("");
  const [direccionCita, setDireccionCita] = useState("");
  const [solucionText, setSolucionText] = useState("");
  const [slaRespuesta, setSlaRespuesta] = useState("");
  const [slaSolucion, setSlaSolucion] = useState("");
  const [jsonVisible, setJsonVisible] = useState(false);
  const [botPayload, setBotPayload] = useState(null);

  const tecnicos = useTecnicos();

  const { incidencias, loading, error, cerrar, cambiarEstatus } =
    useIncidencias({ estatus: filterEstatus, search });

  const nombreTecnico = (t) =>
    t.tecnicoAsignado ||
    tecnicos.find((x) => String(x.id) === String(t.tecnico_id))?.nombre ||
    "Sin asignar";

  const filteredTickets = incidencias.filter((t) => {
    if (filterEstatus === "Todos") {
      return t.estatus !== "Solucionado" && t.estatus !== "No Solucionado";
    }
    return t.estatus === filterEstatus;
  });

  const handleAbrirDespacho = (ticket) => {
    setSelectedTicket(ticket);
    setModoModal("despachar");
    setTecnicoId(ticket.tecnico_id || "");
    setServicioId(ticket.servicio_id || "");
    setServiciosDisponibles([]);
    if (ticket.cita) {
      setFechaCita(ticket.cita.fecha_cita || "");
      setHoraCita(ticket.cita.hora_cita || "");
      setDireccionCita(ticket.cita.direccion || "");
    } else {
      setFechaCita("");
      setHoraCita("");
      setDireccionCita("");
    }

    incidenciasService
      .getServiciosDisponibles(ticket.id)
      .then(setServiciosDisponibles)
      .catch((err) => console.error("getServiciosDisponibles:", err));
  };

  const handleAbrirCierre = (ticket) => {
    setSelectedTicket(ticket);
    setModoModal("cerrar");
    setSolucionText("");
    setSlaRespuesta(ticket.slaRespuesta || "");
    setSlaSolucion(ticket.slaSolucion || "");
  };

  const handleFechaCitaChange = (e) => {
    const valor = e.target.value;
    if (valor && new Date(`${valor}T00:00:00`).getDay() === 0) {
      Swal.fire(
        "Día no disponible",
        "No se pueden agendar citas en domingo. Elige de lunes a viernes.",
        "warning",
      );
      return;
    }
    setFechaCita(valor);
  };

  const handleHoraCitaChange = (e) => {
    const valor = e.target.value;
    if (valor && (valor < "08:30" || valor > "20:00")) {
      Swal.fire(
        "Horario fuera de rango",
        "El horario de atención para citas es de 8:30 a.m. a 8:00 p.m.",
        "warning",
      );
      return;
    }
    setHoraCita(valor);
  };

  const handleGuardarDespacho = async () => {
    const esPresencial =
      selectedTicket.clasificacion === "Presencial" ||
      selectedTicket.clasificacion === "presencial";

    if (esPresencial && fechaCita && horaCita) {
      const diaSemana = new Date(`${fechaCita}T00:00:00`).getDay();
      if (diaSemana === 0) {
        Swal.fire(
          "Día no disponible",
          "No se pueden agendar citas en domingo. Elige de lunes a viernes.",
          "warning",
        );
        return;
      }
      if (horaCita < "08:30" || horaCita > "20:00") {
        Swal.fire(
          "Horario fuera de rango",
          "El horario de atención para citas es de 8:30 a.m. a 8:00 p.m.",
          "warning",
        );
        return;
      }
    }

    const payload = {
      estatus: "En Proceso",
      tecnico_id: tecnicoId || null,
      servicio_id: servicioId || null,
    };

    if (esPresencial) {
      payload.cita = {
        fecha_cita: fechaCita,
        hora_cita: horaCita,
        direccion: direccionCita,
      };
    }

    const exito = await cambiarEstatus(selectedTicket.id, payload);

    if (exito) {
      setSelectedTicket(null);
      Swal.fire({
        title: "Ticket en proceso",
        text: `${selectedTicket.ticket} — Asignado y agendado correctamente.`,
        icon: "info",
        confirmButtonColor: "#2541b8",
        timer: 2000,
        timerProgressBar: true,
      });
    }
  };

  const handleCerrarTicket = async () => {
    if (!solucionText.trim()) return;

    const resultado = await cerrar(selectedTicket.id, {
      solucionAplicada: solucionText.trim(),
      slaRespuestaHoras: slaRespuesta || null,
      slaSolucionHoras: slaSolucion || null,
    });

    if (!resultado) return;

    setBotPayload(resultado.botPayload);
    setJsonVisible(true);
    setSelectedTicket(null);

    Swal.fire({
      title: "Ticket cerrado",
      text: `${resultado.incidencia.ticket} — Solución registrada correctamente.`,
      icon: "success",
      confirmButtonColor: "#2541b8",
      timer: 2000,
      timerProgressBar: true,
    });
  };

  if (error)
    return (
      <div className="inc-empty" style={{ color: "#ef4444" }}>
        Error: {error}
      </div>
    );

  return (
    <div className="inc-container">
      <div className="inc-header-view">
        <h1 className="inc-title">Mesa de Control de Incidencias</h1>
        <p className="inc-subtitle">
          Monitoreo y despacho operativo de solicitudes de servicio
        </p>
      </div>

      {/* Toolbar */}
      <div className="inc-toolbar">
        <div className="inc-tabs">
          {ESTATUS_OPCIONES.map((e) => (
            <button
              key={e}
              className={`inc-tab-btn ${filterEstatus === e ? "inc-tab-btn--active" : ""}`}
              onClick={() => setFilterEstatus(e)}
            >
              {e}
            </button>
          ))}
        </div>
        <input
          className="inc-search-input"
          placeholder="Buscar por ticket, empresa o asunto..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Grid de tarjetas */}
      <div className="inc-grid">
        {loading ? (
          <div className="inc-empty">Cargando incidencias...</div>
        ) : filteredTickets.length === 0 ? (
          <div className="inc-empty">
            No hay solicitudes en este estatus operativo.
          </div>
        ) : (
          filteredTickets.map((ticket) => {
            const esRemota =
              ticket.clasificacion === "Remota" ||
              ticket.clasificacion === "remota";
            const anydesk = ticket.anydesk_id || ticket.anydeskId;

            return (
              <div
                key={ticket.ticket}
                className={`inc-card inc-card--${ticket.estatus.toLowerCase().replace(" ", "")}`}
              >
                <div className="inc-card-header">
                  <span className="inc-card-id">{ticket.ticket}</span>
                  <span className="inc-card-type">
                    {esRemota ? "Remoto" : "Presencial"}
                  </span>
                  <span
                    className={`inc-tag inc-tag--${ticket.estatus.toLowerCase().replace(" ", "")}`}
                  >
                    {ticket.estatus}
                  </span>
                </div>

                <div className="inc-card-body">
                  <h4 className="inc-card-empresa">{ticket.empresaNombre}</h4>
                  <p className="inc-card-asunto">{ticket.asunto}</p>
                  <div className="inc-card-meta">
                    <span>
                      Afectado: <strong>{ticket.usuarioAfectado || "—"}</strong>
                    </span>
                    <span>
                      Técnico: <strong>{nombreTecnico(ticket)}</strong>
                    </span>
                    {ticket.servicioNombre && (
                      <span>
                        Servicio: <strong>{ticket.servicioNombre}</strong>
                      </span>
                    )}
                    {ticket.limiteIncidencias != null && (
                      <span>
                        Incidencias de póliza:{" "}
                        <strong>
                          {ticket.contadorIncidencias ?? 0}/
                          {ticket.limiteIncidencias}
                        </strong>
                      </span>
                    )}
                    {esRemota && (
                      <span className="inc-card-anydesk">
                        AnyDesk: <strong>{anydesk || "Sin especificar"}</strong>
                      </span>
                    )}
                  </div>
                </div>

                <div
                  className="inc-card-footer"
                  style={{ gap: "8px", display: "flex" }}
                >
                  {ticket.estatus === "Abierto" && (
                    <button
                      className="inc-btn-manage"
                      style={{ background: "#2541b8", color: "#fff" }}
                      onClick={() => handleAbrirDespacho(ticket)}
                    >
                      Asignar y Programar
                    </button>
                  )}

                  {ticket.estatus === "En Proceso" && (
                    <button
                      className="inc-btn-manage"
                      style={{ background: "#16a34a", color: "#fff" }}
                      onClick={() => handleAbrirCierre(ticket)}
                    >
                      Registrar Solución y Cerrar
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal de gestión */}
      {selectedTicket && (
        <div className="inc-overlay" onClick={() => setSelectedTicket(null)}>
          <div className="inc-modal" onClick={(e) => e.stopPropagation()}>
            <div className="inc-modal-header">
              <div>
                <p className="inc-modal-meta">
                  {selectedTicket.ticket} •{" "}
                  {selectedTicket.polizaAsociada || "Sin Póliza"}
                </p>
                <h3 className="inc-modal-title">
                  {selectedTicket.empresaNombre}
                </h3>
              </div>
              <button
                className="inc-modal-close"
                onClick={() => setSelectedTicket(null)}
              >
                &times;
              </button>
            </div>

            <div className="inc-modal-body">
              <div className="inc-modal-section">
                <label className="inc-modal-label">
                  Descripción del reporte
                </label>
                <p className="inc-modal-text">{selectedTicket.descripcion}</p>
              </div>

              {(selectedTicket.clasificacion === "Remota" ||
                selectedTicket.clasificacion === "remota") && (
                <div
                  className="inc-modal-section"
                  style={{
                    background: "#fff5ef",
                    padding: "12px",
                    borderRadius: "8px",
                    border: "1px solid #fed7bf",
                  }}
                >
                  <label
                    className="inc-modal-label"
                    style={{ color: "#af531e", fontWeight: "bold" }}
                  >
                    Anydesk
                  </label>
                  <p
                    style={{
                      margin: "4px 0 0 0",
                      fontSize: "0.8rem",
                      fontWeight: "700",
                      color: "#8a3e1e",
                    }}
                  >
                    {selectedTicket.anydesk_id ||
                      selectedTicket.anydeskId ||
                      "No especificado"}
                  </p>
                </div>
              )}

              {modoModal === "despachar" && (
                <>
                  <div className="inc-modal-section">
                    <label className="inc-modal-label">
                      Técnico Responsable
                    </label>
                    <select
                      className="inc-modal-input"
                      value={String(tecnicoId)}
                      onChange={(e) => setTecnicoId(e.target.value)}
                    >
                      <option value="">Selecciona un técnico...</option>
                      {tecnicos.map((t) => (
                        <option key={t.id} value={String(t.id)}>
                          {t.nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="inc-modal-section">
                    <label className="inc-modal-label">
                      Servicio de la póliza
                    </label>
                    <select
                      className="inc-modal-input"
                      value={String(servicioId)}
                      onChange={(e) => setServicioId(e.target.value)}
                      disabled={serviciosDisponibles.length === 0}
                    >
                      <option value="">
                        {serviciosDisponibles.length === 0
                          ? "Sin servicios disponibles en la póliza"
                          : "Selecciona un servicio..."}
                      </option>
                      {serviciosDisponibles.map((s) => (
                        <option key={s.id} value={String(s.id)}>
                          {s.nombre} ({s.tipo_nombre})
                        </option>
                      ))}
                    </select>
                  </div>

                  {(selectedTicket.clasificacion === "Presencial" ||
                    selectedTicket.clasificacion === "presencial") && (
                    <div
                      className="inc-modal-section"
                      style={{
                        background: "#fff6f0",
                        padding: "12px",
                        borderRadius: "8px",
                        border: "1px solid #fdd5ba",
                      }}
                    >
                      <label
                        className="inc-modal-label"
                        style={{ color: "#c74702", fontWeight: "bold" }}
                      >
                        Cita para Atención Presencial
                      </label>
                      <div
                        className="inc-modal-sla-row"
                        style={{ marginTop: "8px" }}
                      >
                        <div style={{ flex: 1 }}>
                          <label className="inc-modal-label">Fecha</label>
                          <input
                            className="inc-modal-input"
                            type="date"
                            value={fechaCita}
                            onChange={handleFechaCitaChange}
                          />
                        </div>
                        <div style={{ flex: 1 }}>
                          <label className="inc-modal-label">Hora</label>
                          <input
                            className="inc-modal-input"
                            type="time"
                            min="08:30"
                            max="20:00"
                            value={horaCita}
                            onChange={handleHoraCitaChange}
                          />
                        </div>
                      </div>
                      <div style={{ marginTop: "8px" }}>
                        <label className="inc-modal-label">Dirección</label>
                        <input
                          className="inc-modal-input"
                          placeholder="Sucursal o domicilio..."
                          value={direccionCita}
                          onChange={(e) => setDireccionCita(e.target.value)}
                        />
                      </div>
                    </div>
                  )}
                </>
              )}

              {modoModal === "cerrar" && (
                <>
                  <div className="inc-modal-section">
                    <label className="inc-modal-label">
                      Resolución técnica{" "}
                      <span style={{ color: "#ef4444" }}>*</span>
                    </label>
                    <textarea
                      className="inc-modal-textarea"
                      placeholder="Describe los pasos aplicados para solucionar la falla..."
                      rows={4}
                      value={solucionText}
                      onChange={(e) => setSolucionText(e.target.value)}
                    />
                  </div>

                  <div className="inc-modal-sla-row">
                    <div className="inc-modal-section" style={{ flex: 1 }}>
                      <label className="inc-modal-label">
                        SLA Respuesta (hrs)
                      </label>
                      <input
                        className="inc-modal-input"
                        type="number"
                        min="0"
                        step="0.5"
                        placeholder="Ej. 0.5"
                        value={slaRespuesta}
                        onChange={(e) => setSlaRespuesta(e.target.value)}
                      />
                    </div>
                    <div className="inc-modal-section" style={{ flex: 1 }}>
                      <label className="inc-modal-label">
                        SLA Solución (hrs)
                      </label>
                      <input
                        className="inc-modal-input"
                        type="number"
                        min="0"
                        step="0.5"
                        placeholder="Ej. 3.5"
                        value={slaSolucion}
                        onChange={(e) => setSlaSolucion(e.target.value)}
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="inc-modal-footer">
              <button
                className="inc-btn-cancel"
                onClick={() => setSelectedTicket(null)}
              >
                Volver
              </button>

              {modoModal === "despachar" ? (
                <button
                  className="inc-btn-submit"
                  style={{ background: "#2541b8" }}
                  onClick={handleGuardarDespacho}
                >
                  Pasar a En Proceso
                </button>
              ) : (
                <button
                  className="inc-btn-submit"
                  style={{ background: "#16a34a" }}
                  disabled={!solucionText.trim()}
                  onClick={handleCerrarTicket}
                >
                  Clausurar y Solucionar
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
