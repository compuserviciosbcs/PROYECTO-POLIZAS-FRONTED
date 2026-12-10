/* VISTAL GENERAL DE CALENDARIO */
import { useState } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import listPlugin from "@fullcalendar/list";
import interactionPlugin from "@fullcalendar/interaction";
import Swal from "sweetalert2";
import { useCalendario } from "../services/useCalendario.js";
import { useEmpresas } from "../services/useEmpresas.js";
import { useTecnicos } from "../services/useIncidencias.js";
import "../css/CalendarView.css";

function dentroDeHorarioHabil(fechaHoraLocal) {
  if (!fechaHoraLocal) return true;
  const [fecha, hora] = fechaHoraLocal.split("T");
  if (!fecha || !hora) return true;
  const diaSemana = new Date(`${fecha}T00:00:00`).getDay();
  if (diaSemana === 0) return false;
  const horaMin = hora.slice(0, 5);
  return horaMin >= "08:30" && horaMin <= "20:00";
}

function NuevoEventoModal({ onClose, onCrear, empresas, tecnicos }) {
  const [form, setForm] = useState({
    empresaId: "",
    tecnicoId: "",
    titulo: "",
    descripcion: "",
    fechaInicio: "",
    fechaFin: "",
  });
  const [guardando, setGuardando] = useState(false);

  const handleChange = (campo) => (e) =>
    setForm((f) => ({ ...f, [campo]: e.target.value }));

  const handleFechaChange = (campo) => (e) => {
    const valor = e.target.value;
    if (valor && !dentroDeHorarioHabil(valor)) {
      Swal.fire(
        "Fuera de horario hábil",
        "Los mantenimientos se agendan de lunes a viernes, de 8:30 a.m. a 8:00 p.m.",
        "warning",
      );
      return;
    }
    setForm((f) => ({ ...f, [campo]: valor }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.titulo.trim() || !form.fechaInicio || !form.fechaFin) return;
    if (form.fechaFin < form.fechaInicio) {
      Swal.fire(
        "Fechas inválidas",
        "La fecha de fin no puede ser anterior a la de inicio.",
        "warning",
      );
      return;
    }
    if (
      !dentroDeHorarioHabil(form.fechaInicio) ||
      !dentroDeHorarioHabil(form.fechaFin)
    ) {
      Swal.fire(
        "Horario fuera de rango",
        "Los mantenimientos se agendan de lunes a viernes, de 8:30 a.m. a 8:00 p.m.",
        "warning",
      );
      return;
    }
    setGuardando(true);
    const creado = await onCrear(form);
    setGuardando(false);
    if (creado) onClose();
  };

  return (
    <div className="crm-modal-overlay" onClick={onClose}>
      <div
        className="crm-modal-content"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="crm-modal-header">
          <h3>Agendar mantenimiento</h3>
          <button
            type="button"
            className="crm-modal-close"
            onClick={onClose}
            aria-label="Cerrar"
          >
            ✕
          </button>
        </div>

        <form className="crm-modal-body" onSubmit={handleSubmit}>
          <label className="cal-form-label">Título</label>
          <input
            className="cal-form-input"
            type="text"
            placeholder="Ej. Mantenimiento preventivo de red"
            value={form.titulo}
            onChange={handleChange("titulo")}
            required
          />

          <label className="cal-form-label">Empresa</label>
          <select
            className="cal-form-input"
            value={form.empresaId}
            onChange={handleChange("empresaId")}
          >
            <option value="">Sin asignar</option>
            {empresas.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.nombre}
              </option>
            ))}
          </select>

          <label className="cal-form-label">Técnico</label>
          <select
            className="cal-form-input"
            value={form.tecnicoId}
            onChange={handleChange("tecnicoId")}
          >
            <option value="">Sin asignar</option>
            {tecnicos.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nombre}
              </option>
            ))}
          </select>

          <label className="cal-form-label">Descripción</label>
          <textarea
            className="cal-form-input"
            rows={3}
            placeholder="Detalle del mantenimiento (opcional)"
            value={form.descripcion}
            onChange={handleChange("descripcion")}
          />

          <div className="cal-form-row">
            <div>
              <label className="cal-form-label">Inicio</label>
              <input
                className="cal-form-input"
                type="datetime-local"
                value={form.fechaInicio}
                onChange={handleFechaChange("fechaInicio")}
                required
              />
            </div>
            <div>
              <label className="cal-form-label">Fin</label>
              <input
                className="cal-form-input"
                type="datetime-local"
                value={form.fechaFin}
                onChange={handleFechaChange("fechaFin")}
                required
              />
            </div>
          </div>

          <button
            className="cal-btn-submit"
            type="submit"
            disabled={guardando}
          >
            {guardando ? "Guardando..." : "Agendar"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function CalendarView() {
  const { eventos, loading, error, crear, reagendar } = useCalendario();
  const { empresas } = useEmpresas();
  const tecnicos = useTecnicos();
  const [modalAbierto, setModalAbierto] = useState(false);

  const handleEventChange = async (changeInfo) => {
    const { event } = changeInfo;
    const ok = await reagendar(event.id, {
      fecha_inicio: event.start.toISOString(),
      fecha_fin: (event.end ?? event.start).toISOString(),
    });
    if (!ok) changeInfo.revert();
  };

  const handleEventClick = (clickInfo) => {
    const { extendedProps, title } = clickInfo.event;
    const esIncidencia = extendedProps.tipo === "incidencia";
    const esAbierta = esIncidencia && extendedProps.incidenciaEstatus === "abierto";

    const badgeClase = esIncidencia
      ? esAbierta
        ? "cal-popup-badge cal-popup-badge--red"
        : "cal-popup-badge cal-popup-badge--green"
      : "cal-popup-badge cal-popup-badge--blue";

    const badgeTexto = esIncidencia
      ? esAbierta
        ? "Sin procesar"
        : "En proceso"
      : "Mantenimiento";

    Swal.fire({
      title: esIncidencia ? `Incidencia ${extendedProps.incidenciaTicket}` : "Mantenimiento",
      html: `
        <div class="cal-popup">
          <span class="${badgeClase}">${badgeTexto}</span>
          <p class="cal-popup-title">${title}</p>
          <div class="cal-popup-row">
            <span class="cal-popup-label">Empresa</span>
            <span class="cal-popup-value">${extendedProps.empresaNombre || "—"}</span>
          </div>
          <div class="cal-popup-row">
            <span class="cal-popup-label">Técnico</span>
            <span class="cal-popup-value">${extendedProps.tecnicoNombre || "Sin asignar"}</span>
          </div>
          ${extendedProps.descripcion ? `<div class="cal-popup-desc">${extendedProps.descripcion}</div>` : ""}
        </div>
      `,
      confirmButtonColor: "#2541b8",
      confirmButtonText: "Cerrar",
    });
  };

  return (
    <div className="cal-container">
      <div className="cal-header">
        <div>
          <h1 className="cal-title">Calendario</h1>
          <p className="cal-subtitle">
            Mantenimientos e incidencias presenciales agendadas
          </p>
        </div>
        <button
          type="button"
          className="cal-btn-primary"
          onClick={() => setModalAbierto(true)}
        >
          + Agendar mantenimiento
        </button>
      </div>

      <div className="cal-legend">
        <span className="cal-legend-item">
          <span className="cal-legend-dot" style={{ background: "#ef4444" }} />
          Incidencia sin procesar
        </span>
        <span className="cal-legend-item">
          <span className="cal-legend-dot" style={{ background: "#16a34a" }} />
          Incidencia en proceso
        </span>
        <span className="cal-legend-item">
          <span className="cal-legend-dot" style={{ background: "#2541b8" }} />
          Mantenimiento
        </span>
      </div>

      {loading && (
        <div className="calendar-loading">Cargando calendario...</div>
      )}
      {!loading && error && (
        <div className="calendar-error">Error: {error}</div>
      )}

      {!loading && !error && (
        <div className="cal-wrapper">
          <FullCalendar
            plugins={[
              dayGridPlugin,
              timeGridPlugin,
              listPlugin,
              interactionPlugin,
            ]}
            initialView="dayGridMonth"
            editable={true}
            eventResizableFromStart={true}
            headerToolbar={{
              left: "prev,next today",
              center: "title",
              right: "dayGridMonth,timeGridWeek,listWeek",
            }}
            events={eventos}
            eventChange={handleEventChange}
            eventClick={handleEventClick}
            eventTextColor="#fff"
            locale="es"
          />
        </div>
      )}

      {modalAbierto && (
        <NuevoEventoModal
          onClose={() => setModalAbierto(false)}
          onCrear={crear}
          empresas={empresas}
          tecnicos={tecnicos}
        />
      )}
    </div>
  );
}
