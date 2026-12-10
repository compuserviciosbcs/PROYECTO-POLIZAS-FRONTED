const API_BASE_URL = import.meta.env.VITE_API_URL;
const getAuthHeaders = (extraHeaders = {}) => {
  const token = localStorage.getItem("token") || "";
  return {
    Authorization: `Bearer ${token}`,
    ...extraHeaders,
  };
};

export const soportecsService = {
  getAll: async () => {
    const response = await fetch(
      `${API_BASE_URL}/ajustes/soportecs-numeros`,
      {
        method: "GET",
        headers: getAuthHeaders(),
      },
    );
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.message || "Error al obtener los números.");
    return data.data || data;
  },

  create: async (nuevoNumero) => {
    const response = await fetch(
      `${API_BASE_URL}/ajustes/soportecs-numeros`,
      {
        method: "POST",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(nuevoNumero),
      },
    );
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.message || "Error al crear el número.");
    return data.data || data;
  },

  update: async (id, datosActualizados) => {
    const response = await fetch(
      `${API_BASE_URL}/ajustes/soportecs-numeros/${id}`,
      {
        method: "PATCH",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(datosActualizados),
      },
    );
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.message || "Error al actualizar el número.");
    return data.data || data;
  },

  delete: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/ajustes/soportecs-numeros/${id}`,
      {
        method: "DELETE",
        headers: getAuthHeaders(),
      },
    );
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.message || "Error al eliminar el número.");
    return data.data || data;
  },
};
