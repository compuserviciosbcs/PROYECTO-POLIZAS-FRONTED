import { useState } from "react";
import Swal from "sweetalert2";
import { useSoporteCS } from "../services/useSoporteCS.js";
import "../css/AjustesSoporteCS.css";

export default function AjustesSoporteCS() {
  const { numeros, loading, error, crear, actualizar, eliminar } =
    useSoporteCS();
  const [telefono, setTelefono] = useState("");
  const [etiqueta, setEtiqueta] = useState("");
  const [guardando, setGuardando] = useState(false);

  const handleAgregar = async (e) => {
    e.preventDefault();
    if (!telefono.trim() || guardando) return;

    setGuardando(true);
    const creado = await crear({ telefono: telefono.trim(), etiqueta: etiqueta.trim() });
    setGuardando(false);

    if (creado) {
      setTelefono("");
      setEtiqueta("");
    }
  };

  const handleToggleActivo = (numero) => {
    actualizar(numero.id, { activo: numero.activo ? 0 : 1 });
  };

  const handleEliminar = async (numero) => {
    const confirm = await Swal.fire({
      title: "¿Eliminar número?",
      text: `Se quitará "${numero.telefono}" de la lista de SoporteCS.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Sí, eliminar",
      cancelButtonText: "Cancelar",
    });
    if (confirm.isConfirmed) {
      eliminar(numero.id);
    }
  };

  return (
    <div className="aj-container">
      <div className="aj-header">
        <h1 className="aj-title">Ajustes</h1>
        <p className="aj-subtitle">
          Números de SoporteCS: cuando una incidencia llega por WhatsApp desde
          uno de estos números, se liga a la empresa correspondiente pero el
          contacto queda registrado como "SoporteCS" en vez de buscar un
          cliente real.
        </p>
      </div>

      <form className="aj-form" onSubmit={handleAgregar}>
        <input
          className="aj-input"
          type="text"
          placeholder="Teléfono (ej. 6121112233)"
          value={telefono}
          onChange={(e) => setTelefono(e.target.value)}
        />
        <input
          className="aj-input"
          type="text"
          placeholder="Etiqueta (opcional, ej. Vendedor 1)"
          value={etiqueta}
          onChange={(e) => setEtiqueta(e.target.value)}
        />
        <button className="aj-btn-add" type="submit" disabled={guardando}>
          + Agregar
        </button>
      </form>

      {loading && <p className="aj-status">Cargando...</p>}
      {error && <p className="aj-status aj-status--error">{error}</p>}

      {!loading && !error && (
        <div className="aj-table-wrap">
          {numeros.length === 0 ? (
            <p className="aj-empty">Todavía no hay números registrados.</p>
          ) : (
            numeros.map((n) => (
              <div className="aj-row" key={n.id}>
                <div className="aj-col-telefono">{n.telefono}</div>
                <div className="aj-col-etiqueta">
                  {n.etiqueta || <span className="aj-muted">Sin etiqueta</span>}
                </div>
                <div className="aj-col-estado">
                  <button
                    className={`aj-badge ${n.activo ? "aj-badge--activo" : "aj-badge--inactivo"}`}
                    onClick={() => handleToggleActivo(n)}
                    title="Clic para cambiar estado"
                  >
                    {n.activo ? "Activo" : "Inactivo"}
                  </button>
                </div>
                <div className="aj-col-actions">
                  <button
                    className="aj-btn-delete"
                    onClick={() => handleEliminar(n)}
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
