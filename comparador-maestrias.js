// ===============================
// 1) URL REAL DE TU GOOGLE SHEET
// ===============================
//alert("ESTE ARCHIVO SE ESTÁ EJECUTANDO");

const URL_PROGRAMAS =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vQdyF8rXp8cDiFe5sSFHirudIPXo64vqcHIA2HLiG8N57koP0MfBlJdsuv71kAuf--gRg4VI_wmbUWt/pub?gid=937064287&single=true&output=csv";

// ===============================
// 2) Convertir CSV → JSON
// ===============================
function csvToJson(csv) {
  const rows = [];
  let current = "";
  let insideQuotes = false;
  let row = [];

  for (let i = 0; i < csv.length; i++) {
    const char = csv[i];
    const next = csv[i + 1];

    if (char === '"' && insideQuotes && next === '"') {
      // Comillas escapadas ("")
      current += '"';
      i++;
    } else if (char === '"') {
      // Entrar o salir de comillas
      insideQuotes = !insideQuotes;
    } else if (char === "," && !insideQuotes) {
      // Fin de campo
      row.push(current.trim());
      current = "";
    } else if ((char === "\n" || char === "\r") && !insideQuotes) {
      // Fin de fila
      if (current.length > 0 || row.length > 0) {
        row.push(current.trim());
        rows.push(row);
        row = [];
        current = "";
      }
    } else {
      current += char;
    }
  }

  // Última fila si quedó algo
  if (current.length > 0 || row.length > 0) {
    row.push(current.trim());
    rows.push(row);
  }

  // Convertir a objetos usando la primera fila como encabezados
  const headers = rows[0];
  const dataRows = rows.slice(1);

  return dataRows.map((values) => {
    const obj = {};
    headers.forEach((h, i) => {
      obj[h] = values[i] || "";
    });
    return obj;
  });
}

// ===============================
// 3) Cargar programas desde Sheets
// ===============================
async function cargarProgramas() {
  const response = await fetch(URL_PROGRAMAS);
  const csv = await response.text();
  return csvToJson(csv);
}

// ===============================
// 4) INICIALIZAR COMPARADOR
// ===============================
async function initComparador() {
  const PROGRAMAS = await cargarProgramas();

  // Filtrar solo MAESTRÍAS según tu campo real
  const maestrias = PROGRAMAS.filter((p) => p["Tipo de Título"] === "Maestría");
  maestrias.sort((a, b) =>
    a["Orientación / enfoque"].localeCompare(b["Orientación / enfoque"]),
  );

  const listaProgramas = document.getElementById("lista-programas");
  const contadorSeleccion = document.getElementById("contador-seleccion");
  const btnComparar = document.getElementById("btn-comparar");
  const btnLimpiar = document.getElementById("btn-limpiar");
  const bloqueComparacion = document.getElementById("bloque-comparacion");
  const mensajeComparador = document.getElementById("mensaje-comparador");
  const tablaComparativaContainer =
    document.getElementById("tabla-comparativa");

  let seleccionados = [];

  // ===============================
  // Render del checklist
  // ===============================
  console.log("RENDER LISTA");

  function renderLista() {
    listaProgramas.innerHTML = "";
    maestrias.forEach((p) => {
      const item = document.createElement("article");
      item.classList.add("programa-item");
      item.innerHTML = `
      <div class="programa-info">
        <div class="linea1">
          <span class="programa-nombre">${p["Nombre del Programa"]}</span>
<span class="guion">–</span>
<span class="sigla">${p["Nombre completo Institución"]} (${p["Sigla Institución"]})</span>

        </div>

        <div class="linea2">
          <span class="label">Área:</span>
          <span class="valor">${p["Área disciplinar"]}</span>
        </div>

        ${
          p["Orientación / enfoque"] &&
          p["Orientación / enfoque"].trim().toLowerCase() !== "no tiene"
            ? `
        <div class="linea3">
          <span class="label">Orientación:</span>
          <span class="valor">${p["Orientación / enfoque"]}</span>
        </div>
      `
            : ""
        }
      </div>

      <div class="programa-check">
        <input type="checkbox" data-id="${p.ID}">
      </div>
    `;

      // ESTA LÍNEA FALTABA
      listaProgramas.appendChild(item);

      // Y TAMBIÉN FALTABA ESTO:
      const chk = item.querySelector("input");
      chk.addEventListener("change", (event) => toggleSeleccion(p, event));
    });
  }

  function toggleSeleccion(programa, event) {
    const checked = event.target.checked;

    if (checked) {
      if (seleccionados.length >= 8) {
        alert("Podés seleccionar hasta 8 programas.");
        event.target.checked = false;
        return;
      }
      seleccionados.push(programa);
    } else {
      seleccionados = seleccionados.filter((p) => p.ID !== programa.ID);
    }
    actualizarEstado();
  }

  function actualizarEstado() {
    contadorSeleccion.textContent = `${seleccionados.length} seleccionados`;
    btnComparar.disabled = false; // siempre activo
    bloqueComparacion.classList.add("oculto");
    mensajeComparador.classList.add("oculto");
    tablaComparativaContainer.innerHTML = "";
  }

  // ===============================
  // Lógica de comparación
  // ===============================
  function comparar() {
    if (seleccionados.length < 2) return;

    const area = seleccionados[0]["Área disciplinar"];
    const orientacion = seleccionados[0]["Orientación / enfoque"];

    const compatibles = seleccionados.every(
      (p) =>
        p["Área disciplinar"] === area &&
        p["Orientación / enfoque"] === orientacion,
    );

    if (!compatibles) {
      mensajeComparador.textContent =
        "Los programas elegidos no se pueden comparar. Para continuar, limpiá la selección y elegí programas que compartan área y orientación.";

      mensajeComparador.classList.remove("oculto");

      return;
    }

    renderTabla();
  }

  // ===============================
  // Render de tabla comparativa
  // ===============================
  function renderTabla() {
    console.log(">>> SE EJECUTÓ renderTabla");
    console.log(">>> CLAVES DEL OBJETO p:", Object.keys(seleccionados[0]));

    bloqueComparacion.classList.remove("oculto");
    tablaComparativaContainer.innerHTML = "";

    const atributos = [
      "Área disciplinar",
      // "Nombre completo Institución",
      "Institución",
      "Orientación / enfoque",
      "Modalidad",
      "Duración",
      "Fecha de inicio",
      "Acreditación Maestría",
      "Director/a",
    ];

    const table = document.createElement("table");

    // ============================
    // CABECERA → ATRIBUTOS
    // ============================
    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");

    headRow.innerHTML = `<th>Programa</th>`;
    atributos.forEach((attr) => {
      headRow.innerHTML += `<th>${attr}</th>`;
    });

    thead.appendChild(headRow);
    table.appendChild(thead);

    // CUERPO → PROGRAMAS COMO FILAS
    // ============================
    const tbody = document.createElement("tbody");

    seleccionados.forEach((p) => {
      console.log("CLAVES DEL OBJETO p:", Object.keys(p)); // ← ACÁ
      const row = document.createElement("tr");

      // Primera celda: nombre del programa
      row.innerHTML = `<td>${p["Nombre del Programa"]}</td>`;

      // Luego cada atributo como columna
      atributos.forEach((attr) => {
        let valor = p[attr] || "";

        // Link oficial
        if (attr === "Link oficial" && valor) {
          valor = `<a href="${valor}" target="_blank">Ver más</a>`;
        }

        row.innerHTML += `<td>${String(valor)}</td>`;
      });

      tbody.appendChild(row);
    });

    table.appendChild(tbody);
    // tablaComparativaContainer.appendChild(table);
    mostrarFlotante(table.outerHTML);
  }

  function limpiarSeleccion() {
    seleccionados = [];
    document
      .querySelectorAll(".programa-check input")
      .forEach((chk) => (chk.checked = false));
    mensajeComparador.classList.add("oculto");

    actualizarEstado();
  }

  btnComparar.addEventListener("click", comparar);
  btnLimpiar.addEventListener("click", limpiarSeleccion);

  renderLista();
  actualizarEstado();
}

initComparador();

const btnVolver = document.getElementById("btn-volver");
if (btnVolver) {
  btnVolver.addEventListener("click", () => {
    window.location.href = "index.html"; // Cambiá si tu buscador tiene otro nombre
  });
}
// === FLOANTE NUEVO: ABRIR Y CERRAR ===

// Mostrar el flotante con contenido dinámico
function mostrarFlotante(htmlContenido) {
  const panel = document.getElementById("flotante-comparacion");
  const contenido = document.getElementById("flotante-contenido");

  contenido.innerHTML = htmlContenido;
  panel.classList.remove("flotante-oculto");
}

// Cerrar el flotante
document.getElementById("flotante-cerrar").addEventListener("click", () => {
  document
    .getElementById("flotante-comparacion")
    .classList.add("flotante-oculto");
});
// === DRAG & DROP DEL FLOTANTE ===
(function () {
  const panel = document.getElementById("flotante-comparacion");
  const header = document.getElementById("flotante-header");

  let offsetX = 0;
  let offsetY = 0;
  let isDragging = false;

  header.addEventListener("mousedown", (e) => {
    isDragging = true;

    const rect = panel.getBoundingClientRect();
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;

    panel.style.transition = "none";
  });

  document.addEventListener("mousemove", (e) => {
    if (!isDragging) return;

    panel.style.left = `${e.clientX - offsetX}px`;
    panel.style.top = `${e.clientY - offsetY}px`;

    // Desactiva el centrado una vez que el usuario lo mueve
    panel.style.transform = "none";
  });

  document.addEventListener("mouseup", () => {
    isDragging = false;
  });
})();

// === BOTONES: COPIAR / DESCARGAR / EXPORTAR ===

// COPIAR
document.getElementById("btn-copiar").addEventListener("click", () => {
  const contenido = document.getElementById("flotante-contenido").innerText;
  navigator.clipboard.writeText(contenido);
  alert("Comparación copiada al portapapeles");
});

// DESCARGAR TXT
document.getElementById("btn-descargar").addEventListener("click", () => {
  const contenido = document.getElementById("flotante-contenido").innerText;
  const blob = new Blob([contenido], { type: "text/plain" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "comparacion.txt";
  a.click();

  URL.revokeObjectURL(url);
});
