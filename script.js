// JS preparado para futuro uso dinámico.
// Por ahora NO oculta nada porque vos querés ver todos los campos.

// Ejemplo de estructura para cuando lleguen datos reales:
const datos = {
  preinscripcion: "",
  inscripcion: "",
  admision: "",
};

// Cuando quieras activar la lógica dinámica, podés usar algo así:
function actualizarBloque4() {
  const bloque4 = document.getElementById("bloque4");
  const items = bloque4.querySelectorAll(".item");

  // Por ahora NO ocultamos nada.
  // Más adelante, si querés ocultar ítems vacíos, lo activamos.
}

actualizarBloque4();
