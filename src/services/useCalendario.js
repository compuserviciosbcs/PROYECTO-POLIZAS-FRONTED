import { useState, useEffect, useCallback } from "react";
import Swal from "sweetalert2";
import { calendarioService } from "../services/calendarioService.js";

const COLOR_MANTENIMIENTO = { bg: "#2541b8", border: "#1a2f7a" };
const COLOR_INCIDENCIA_ABIERTA = { bg: "#ef4444", border: "#b91c1c" };
const COLOR_INCIDENCIA_EN_PROCESO = { bg: "#16a34a", border: "#15803d" };

const colorDeEvento = (m) => {
  if (m.tipo !== "incidencia") return COLOR_MANTENIMIENTO;
  return m.incidencia_estatus === "abierto"
    ? COLOR_INCIDENCIA_ABIERTA
    : COLOR_INCIDENCIA_EN_PROCESO;
};

const mapEvento = (m) => ({
  id: String(m.id),
  title: m.titulo,
  start: m.fecha_inicio,
  end: m.fecha_fin,
  backgroundColor: colorDeEvento(m).bg,
  borderColor: colorDeEvento(m).border,
  extendedProps: {
    tipo: m.tipo,
    descripcion: m.descripcion,
    empresaNombre: m.empresa_nombre,
    tecnicoNombre: m.tecnico_nombre,
    incidenciaId: m.incidencia_id,
    incidenciaTicket: m.incidencia_ticket,
    incidenciaEstatus: m.incidencia_estatus,
    reagendado: Boolean(m.reagendado),
  },
});

export function useCalendario(filtros = {}) {
  const [eventos, setEventos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const cargar = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await calendarioService.getAll(filtros);
      setEventos(data.map(mapEvento));
    } catch (err) {
      console.error("useCalendario:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [
    filtros.empresa_id,
    filtros.tecnico_id,
    filtros.tipo,
    filtros.desde,
    filtros.hasta,
  ]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const crear = async (form) => {
    try {
      const creado = await calendarioService.create({
        empresa_id: form.empresaId || null,
        tecnico_id: form.tecnicoId || null,
        tipo: "mantenimiento",
        titulo: form.titulo,
        descripcion: form.descripcion,
        fecha_inicio: form.fechaInicio,
        fecha_fin: form.fechaFin,
      });
      setEventos((prev) => [...prev, mapEvento(creado)]);
      Swal.fire({
        title: "Mantenimiento agendado",
        icon: "success",
        confirmButtonColor: "#2541b8",
        timer: 1800,
        timerProgressBar: true,
      });
      return creado;
    } catch (err) {
      Swal.fire(
        "Error",
        err.message ?? "No se pudo agendar el mantenimiento.",
        "error",
      );
      return null;
    }
  };

  const reagendar = async (id, { fecha_inicio, fecha_fin }) => {
    try {
      const actual = eventos.find((e) => e.id === id);
      if (!actual) return null;

      const actualizado = await calendarioService.update(id, {
        titulo: actual.title,
        descripcion: actual.extendedProps.descripcion,
        fecha_inicio,
        fecha_fin,
        tipo: actual.extendedProps.tipo,
        incidencia_id: actual.extendedProps.incidenciaId,
        reagendado: 1,
      });

      setEventos((prev) =>
        prev.map((e) => (e.id === id ? mapEvento(actualizado) : e)),
      );
      return actualizado;
    } catch (err) {
      Swal.fire("Error", err.message ?? "No se pudo reagendar.", "error");
      return null;
    }
  };

  const eliminar = async (id) => {
    const confirm = await Swal.fire({
      title: "¿Eliminar evento del calendario?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Sí, eliminar",
      cancelButtonText: "Cancelar",
    });
    if (!confirm.isConfirmed) return false;

    try {
      await calendarioService.delete(id);
      setEventos((prev) => prev.filter((e) => e.id !== id));
      return true;
    } catch (err) {
      Swal.fire("Error", err.message ?? "No se pudo eliminar.", "error");
      return false;
    }
  };

  return {
    eventos,
    loading,
    error,
    crear,
    reagendar,
    eliminar,
    recargar: cargar,
  };
}
