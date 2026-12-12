import { useState } from "react";
import Swal from "sweetalert2";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { COMPUSERVICIOS_LOGO_PNG } from "../assets/compuserviciosLogoBase64.js";

const BRAND = {
  navy: [10, 22, 40],
  azul: [13, 71, 161],
  cian: [0, 180, 216],
  naranja: [255, 107, 53],
  rojo: [198, 40, 40],
  verde: [46, 125, 50],
  amarillo: [180, 120, 10],
  grisTexto: [100, 116, 139],
  grisFondo: [248, 250, 252],
};

const ESTATUS_CONFIG = {
  abierto: { label: "Abierto" },
  pendiente: { label: "Pendiente" },
  solucionado: { label: "Solucionado" },
  "no solucionado": { label: "No solucionado" },
};

const formatDateInput = (date) => {
  const d = new Date(date);
  const month = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
};

export default function ReporteModal({ empresa, onClose }) {
  const hoy = new Date();
  const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);

  const [desde, setDesde] = useState(formatDateInput(inicioMes));
  const [hasta, setHasta] = useState(formatDateInput(hoy));

  /* Filtrado por fechha */
  const incidenciasFiltradas = (empresa.incidencias || []).filter((inc) => {
    if (!inc.fecha) return false;
    const fechaLimpia = inc.fecha.split(" ")[0].split("T")[0];
    if (desde && fechaLimpia < desde) return false;
    if (hasta && fechaLimpia > hasta) return false;
    return true;
  });

  const handleDescargar = () => {
    if (desde && hasta && desde > hasta) {
      Swal.fire(
        "Rango inválido",
        "La fecha de inicio no puede ser posterior a la fecha final.",
        "warning",
      );
      return;
    }

    try {
      const doc = new jsPDF();

      /* Encabezado de marca */
      doc.setFillColor(...BRAND.navy);
      doc.rect(0, 0, 210, 26, "F");

      doc.addImage(COMPUSERVICIOS_LOGO_PNG, "PNG", 14, 8, 30, 9.9);

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(13);
      doc.setFont("helvetica", "bold");
      doc.text("REPORTE DE INCIDENCIAS Y TICKETS", 50, 15.5);

      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(184, 196, 217);
      doc.text(`Generado: ${formatDateInput(new Date())}`, 196, 15.5, {
        align: "right",
      });

      doc.setFillColor(...BRAND.cian);
      doc.rect(0, 26, 210, 1.3, "F");

      /* Información de la empresa */
      doc.setTextColor(...BRAND.navy);
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text(empresa.nombre || "Empresa", 14, 34);

      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...BRAND.grisTexto);
      doc.text(
        `RFC: ${empresa.rfc || "—"}  |  Contacto: ${empresa.contactoPrincipal || "—"}  |  Tel: ${empresa.telefono || "—"}`,
        14,
        40,
      );
      doc.setFont("helvetica", "italic");
      doc.text(
        `Periodo evaluado: ${desde || "Inicio"} hasta ${hasta || "Hoy"}`,
        14,
        46,
      );

      /* Resumen */
      const total = incidenciasFiltradas.length;
      const resueltos = incidenciasFiltradas.filter(
        (i) => i.estatus === "solucionado",
      ).length;
      const pendientes = incidenciasFiltradas.filter(
        (i) => i.estatus === "abierto" || i.estatus === "pendiente",
      ).length;

      const statCard = (x, label, value, color) => {
        doc.setFillColor(...BRAND.grisFondo);
        doc.roundedRect(x, 52, 58, 16, 2, 2, "F");
        doc.setFillColor(...color);
        doc.rect(x, 52, 1.6, 16, "F");

        doc.setFontSize(7.5);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(...BRAND.grisTexto);
        doc.text(label.toUpperCase(), x + 6, 59);

        doc.setFontSize(15);
        doc.setTextColor(...color);
        doc.text(String(value), x + 6, 66);
      };

      statCard(14, "Tickets en periodo", total, BRAND.navy);
      statCard(76, "Solucionados", resueltos, BRAND.verde);
      statCard(138, "Pendientes/Abiertos", pendientes, BRAND.naranja);

      /* FILAs para la tabla */
      const rows = incidenciasFiltradas.map((inc) => {
        const estatus =
          ESTATUS_CONFIG[inc.estatus]?.label || inc.estatus || "—";
        const fecha = (inc.fecha || "—").split("T")[0];
        return [
          inc.ticket || "—",
          fecha,
          inc.usuarioAfectado || "—",
          inc.asunto || "—",
          inc.tecnico || "—",
          inc.servicioNombre || "—",
          estatus,
          inc.slaSolucionHoras ? `${inc.slaSolucionHoras} hrs` : "—",
        ];
      });

      autoTable(doc, {
        startY: 76,
        head: [
          [
            "Ticket",
            "Fecha",
            "Solicitante",
            "Asunto",
            "Técnico",
            "Servicio",
            "Estatus",
            "SLA Sol.",
          ],
        ],
        body:
          rows.length > 0
            ? rows
            : [
                [
                  "—",
                  "—",
                  "—",
                  "No se encontraron tickets en el periodo seleccionado",
                  "—",
                  "—",
                  "—",
                  "—",
                ],
              ],
        styles: { fontSize: 7.5, cellPadding: 2.5 },
        headStyles: {
          fillColor: BRAND.navy,
          textColor: 255,
          fontStyle: "bold",
        },
        alternateRowStyles: { fillColor: BRAND.grisFondo },
        columnStyles: {
          0: { cellWidth: 20, fontStyle: "bold" },
          1: { cellWidth: 23 },
          2: { cellWidth: 25 },
          3: { cellWidth: "auto" },
          4: { cellWidth: 22 },
          5: { cellWidth: 24 },
          6: { cellWidth: 22 },
          7: { cellWidth: 14 },
        },
        didParseCell: (data) => {
          if (data.section === "body" && data.column.index === 6) {
            const raw = String(data.cell.raw).toLowerCase();
            if (raw.includes("no solucionado") || raw.includes("no_solucionado")) {
              data.cell.styles.textColor = BRAND.rojo;
              data.cell.styles.fontStyle = "bold";
            } else if (raw.includes("solucionado")) {
              data.cell.styles.textColor = BRAND.verde;
              data.cell.styles.fontStyle = "bold";
            } else if (raw.includes("abierto")) {
              data.cell.styles.textColor = BRAND.rojo;
              data.cell.styles.fontStyle = "bold";
            } else if (raw.includes("pendiente")) {
              data.cell.styles.textColor = BRAND.amarillo;
              data.cell.styles.fontStyle = "bold";
            }
          }
        },
      });

      let detalleY = (doc.lastAutoTable?.finalY || 70) + 10;
      const pageHeight = doc.internal.pageSize.getHeight();

      const colorPorEstatus = (estatus) => {
        if (estatus === "solucionado") return BRAND.verde;
        if (estatus === "no_solucionado" || estatus === "no solucionado")
          return BRAND.rojo;
        if (estatus === "abierto") return BRAND.rojo;
        if (estatus === "pendiente") return BRAND.amarillo;
        return BRAND.grisTexto;
      };

      if (incidenciasFiltradas.length > 0) {
        doc.setFontSize(11);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(...BRAND.navy);
        doc.text("Detalle de solicitudes", 14, detalleY);
        detalleY += 6;

        incidenciasFiltradas.forEach((inc) => {
          if (detalleY > pageHeight - 30) {
            doc.addPage();
            detalleY = 20;
          }

          doc.setFillColor(...BRAND.grisFondo);
          doc.roundedRect(14, detalleY - 4, 182, 26, 2, 2, "F");
          doc.setFillColor(...colorPorEstatus(inc.estatus));
          doc.rect(14, detalleY - 4, 1.6, 26, "F");

          doc.setFontSize(9);
          doc.setFont("helvetica", "bold");
          doc.setTextColor(...BRAND.navy);
          doc.text(
            `${inc.ticket || "—"}  ·  ${inc.asunto || "—"}`,
            18,
            detalleY + 1,
          );

          doc.setFontSize(8);
          doc.setFont("helvetica", "normal");
          doc.setTextColor(...BRAND.grisTexto);
          doc.text(
            `Solicitante: ${inc.usuarioAfectado || "—"}  |  Técnico: ${inc.tecnico || "—"}  |  Servicio: ${inc.servicioNombre || "—"} (${inc.servicioTipoNombre || "—"})`,
            18,
            detalleY + 7,
          );
          doc.text(
            `Descripción: ${(inc.descripcion || "—").slice(0, 110)}`,
            18,
            detalleY + 13,
          );
          doc.text(
            `Solución aplicada: ${(inc.solucionAplicada || "Sin registrar").slice(0, 110)}`,
            18,
            detalleY + 19,
          );

          detalleY += 32;
        });
      }

      if (detalleY > pageHeight - 20) {
        doc.addPage();
        detalleY = 20;
      }
      doc.setFontSize(8);
      doc.setFont("helvetica", "italic");
      doc.setTextColor(...BRAND.grisTexto);
      doc.text(
        "CompuServicios BCS · Soluciones tecnológicas a tu alcance · La Paz, Baja California Sur",
        105,
        detalleY + 6,
        { align: "center" },
      );

      const totalPaginas = doc.internal.getNumberOfPages();
      for (let i = 1; i <= totalPaginas; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(...BRAND.grisTexto);
        doc.text(
          `CompuServicios BCS · Página ${i} de ${totalPaginas}`,
          105,
          pageHeight - 8,
          { align: "center" },
        );
      }

      const nombreSanitizado = (empresa.nombre || "empresa")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "_");
      doc.save(`reporte_tickets_${nombreSanitizado}_${desde}_a_${hasta}.pdf`);
      onClose();
    } catch (err) {
      console.error(err);
      Swal.fire(
        "Error",
        "Ocurrió un error al generar el archivo PDF.",
        "error",
      );
    }
  };

  return (
    <div className="uf-overlay" onClick={onClose}>
      <div className="uf-card uf-card--md" onClick={(e) => e.stopPropagation()}>
        <div className="uf-header">
          <div>
            <p className="uf-modal-sub">Reporte de tickets</p>
            <h2 className="uf-title">Descargar reporte en PDF</h2>
          </div>
          <button className="uf-close" onClick={onClose}>
            <svg viewBox="0 0 20 20" fill="none" width="16" height="16">
              <path
                d="M5 5l10 10M15 5L5 15"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="uf-body">
          <p
            style={{
              color: "#64748b",
              fontSize: "0.88rem",
              marginBottom: "1rem",
            }}
          >
            El reporte por defecto abarca desde el primer día del mes actual
            hasta hoy. Puedes editar las fechas libremente.
          </p>

          <div className="uf-row">
            <div className="uf-field uf-field--grow">
              <label className="uf-label">Desde</label>
              <input
                type="date"
                className="uf-input"
                value={desde}
                onChange={(e) => setDesde(e.target.value)}
              />
            </div>
            <div className="uf-field uf-field--grow">
              <label className="uf-label">Hasta</label>
              <input
                type="date"
                className="uf-input"
                value={hasta}
                onChange={(e) => setHasta(e.target.value)}
              />
            </div>
          </div>

          <div className="vp-preview" style={{ marginTop: "1rem" }}>
            <div className="vp-preview-row">
              <span className="vp-preview-nombre">
                Tickets dentro del periodo
              </span>
              <span
                className="vp-preview-meta"
                style={{ fontWeight: 700, color: "#1a2f7a" }}
              >
                {incidenciasFiltradas.length} encontradas
              </span>
            </div>
          </div>
        </div>

        <div className="uf-footer">
          <button className="uf-btn uf-btn--secondary" onClick={onClose}>
            Cancelar
          </button>
          <button className="uf-btn uf-btn--primary" onClick={handleDescargar}>
            Descargar PDF
          </button>
        </div>
      </div>
    </div>
  );
}
