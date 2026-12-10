import { useState, useEffect } from "react";
import Swal from "sweetalert2";
import { soportecsService } from "./soportecsService.js";

export function useSoporteCS() {
  const [numeros, setNumeros] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const cargar = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await soportecsService.getAll();
        setNumeros(data);
      } catch (err) {
        console.error("useSoporteCS:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    cargar();
  }, []);

  const crear = async (nuevoNumero) => {
    try {
      const creado = await soportecsService.create(nuevoNumero);
      setNumeros((prev) => [creado, ...prev]);
      return creado;
    } catch (err) {
      Swal.fire("Error", err.message ?? "No se pudo crear el número.", "error");
      return null;
    }
  };

  const actualizar = async (id, datos) => {
    try {
      const actualizado = await soportecsService.update(id, datos);
      setNumeros((prev) =>
        prev.map((n) => (n.id === id ? actualizado : n)),
      );
      return actualizado;
    } catch (err) {
      Swal.fire(
        "Error",
        err.message ?? "No se pudo actualizar el número.",
        "error",
      );
      return null;
    }
  };

  const eliminar = async (id) => {
    try {
      await soportecsService.delete(id);
      setNumeros((prev) => prev.filter((n) => n.id !== id));
      return true;
    } catch (err) {
      Swal.fire(
        "Error",
        err.message ?? "No se pudo eliminar el número.",
        "error",
      );
      return false;
    }
  };

  return { numeros, loading, error, crear, actualizar, eliminar };
}
