import { useState } from "react";
import Swal from "sweetalert2";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { COMPUSERVICIOS_LOGO_PNG } from "../assets/compuserviciosLogoBase64.js";

const BRAND = {
  navy: [10, 22, 40],
  cian: [0, 180, 216],
  naranja: [255, 107, 53],
  rojo: [198, 40, 40],
  verde: [46, 125, 50],
  grisTexto: [100, 116, 139],
  grisFondo: [248, 250, 252],
};

const formatDateInput = (date) => {
  const d = new Date(date);
  const month = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
};

const formatMoney = (n) =>
  n == null ? "—" : `$${n.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function ComparativaModal({ empresa, onClose }) {
  const hoy = new Date();
  const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);

  const [desde, setDesde] = useState(formatDateInput(inicioMes));
  const [hasta, setHasta] = useState(formatDateInput(hoy));

  const incidenciasFiltradas = (empresa.incidencias || []).filter((inc) => {
    if (!inc.fecha) return false;
    const fechaLimpia = inc.fecha.split(" ")[0].split("T")[0];
    if (desde && fechaLimpia < desde) return false;
    if (hasta && fechaLimpia > hasta) return false;
    return true;
  });

  const conPrecio = incidenciasFiltradas.filter((i) => i.servicioCosto != null);
  const totalReal = conPrecio.reduce((acc, i) => acc + i.servicioCosto, 0);
  const totalPoliza = conPrecio.reduce(
    (acc, i) => acc + i.servicioCosto * (1 - (i.polizaDescuento || 0) / 100),
    0,
  );
  const ahorroTotal = totalReal - totalPoliza;
  const ahorroPorcentaje = totalReal > 0 ? (ahorroTotal / totalReal) * 100 : 0;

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

      doc.setFillColor(...BRAND.navy);
      doc.rect(0, 0, 210, 26, "F");
      doc.addImage(COMPUSERVICIOS_LOGO_PNG, "PNG", 14, 8, 30, 9.9);
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(13);
      doc.setFont("helvetica", "bold");
      doc.text("REPORTE DE COMPARATIVA DE VALOR", 50, 15.5);
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(184, 196, 217);
      doc.text(`Generado: ${formatDateInput(new Date())}`, 196, 15.5, {
        align: "right",
      });
      doc.setFillColor(...BRAND.cian);
      doc.rect(0, 26, 210, 1.3, "F");

      doc.setTextColor(...BRAND.navy);
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text(empresa.nombre || "Empresa", 14, 34);

      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...BRAND.grisTexto);
      doc.text(
        `RFC: ${empresa.rfc || "—"}  |  Contacto: ${empresa.contactoPrincipal || "—"}`,
        14,
        40,
      );
      doc.setFont("helvetica", "italic");
      doc.text(
        `Periodo evaluado: ${desde || "Inicio"} hasta ${hasta || "Hoy"}`,
        14,
        46,
      );

      const statCard = (x, label, value, color) => {
        doc.setFillColor(...BRAND.grisFondo);
        doc.roundedRect(x, 52, 58, 16, 2, 2, "F");
        doc.setFillColor(...color);
        doc.rect(x, 52, 1.6, 16, "F");

        doc.setFontSize(7.5);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(...BRAND.grisTexto);
        doc.text(label.toUpperCase(), x + 6, 59);

        doc.setFontSize(13);
        doc.setTextColor(...color);
        doc.text(value, x + 6, 66);
      };

      statCard(14, "Costo a precio real", formatMoney(totalReal), BRAND.rojo);
      statCard(76, "Costo con póliza", formatMoney(totalPoliza), BRAND.navy);
      statCard(
        138,
        "Ahorro total",
        `${formatMoney(ahorroTotal)} (${ahorroPorcentaje.toFixed(0)}%)`,
        BRAND.verde,
      );

      const rows = incidenciasFiltradas.map((inc) => {
        const fecha = (inc.fecha || "—").split("T")[0];
        const tienePrecio = inc.servicioCosto != null;
        const precioPoliza = tienePrecio
          ? inc.servicioCosto * (1 - (inc.polizaDescuento || 0) / 100)
          : null;
        const ahorro = tienePrecio ? inc.servicioCosto - precioPoliza : null;
        return [
          fecha,
          inc.servicioTipoNombre || inc.clasificacion || "—",
          inc.asunto || "—",
          inc.servicioNombre || "Sin servicio asignado",
          formatMoney(inc.servicioCosto),
          formatMoney(precioPoliza),
          formatMoney(ahorro),
        ];
      });

      autoTable(doc, {
        startY: 76,
        head: [
          [
            "Fecha",
            "Tipo",
            "Asunto",
            "Servicio aplicado",
            "Precio real",
            "Precio póliza",
            "Ahorro",
          ],
        ],
        body:
          rows.length > 0
            ? rows
            : [
                [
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
          0: { cellWidth: 22 },
          1: { cellWidth: 26 },
          2: { cellWidth: "auto" },
          3: { cellWidth: 36 },
          4: { cellWidth: 22, halign: "right" },
          5: { cellWidth: 24, halign: "right" },
          6: { cellWidth: 22, halign: "right" },
        },
        didParseCell: (data) => {
          if (data.section === "body" && data.column.index === 6) {
            if (data.cell.raw !== "—") {
              data.cell.styles.textColor = BRAND.verde;
              data.cell.styles.fontStyle = "bold";
            }
          }
        },
      });

      const pageHeight = doc.internal.pageSize.getHeight();
      let notaY = (doc.lastAutoTable?.finalY || 76) + 10;
      if (notaY > pageHeight - 20) {
        doc.addPage();
        notaY = 20;
      }
      doc.setFontSize(8);
      doc.setFont("helvetica", "italic");
      doc.setTextColor(...BRAND.grisTexto);
      doc.text(
        "CompuServicios BCS · Soluciones tecnológicas a tu alcance · La Paz, Baja California Sur",
        105,
        notaY,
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
      doc.save(`comparativa_valor_${nombreSanitizado}_${desde}_a_${hasta}.pdf`);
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
            <p className="uf-modal-sub">Reporte de valor</p>
            <h2 className="uf-title">Comparativa: precio real vs póliza</h2>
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
            Muestra, por cada ticket del periodo, el costo de catálogo del
            servicio aplicado contra el precio ya con el descuento de la
            póliza de esta empresa, para que se vea el ahorro acumulado.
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
              <span className="vp-preview-nombre">Ahorro estimado</span>
              <span
                className="vp-preview-meta"
                style={{ fontWeight: 700, color: "#166534" }}
              >
                {formatMoney(ahorroTotal)} ({ahorroPorcentaje.toFixed(0)}%)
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
