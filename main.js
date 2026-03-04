// ===============================
//  CONFIGURACIÓN GOOGLE SHEETS
// ===============================

const urls = {
  programas:
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vQdyF8rXp8cDiFe5sSFHirudIPXo64vqcHIA2HLiG8N57koP0MfBlJdsuv71kAuf--gRg4VI_wmbUWt/pub?gid=937064287&single=true&output=csv",
  instituciones:
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vQdyF8rXp8cDiFe5sSFHirudIPXo64vqcHIA2HLiG8N57koP0MfBlJdsuv71kAuf--gRg4VI_wmbUWt/pub?gid=1473199340&single=true&output=csv",
  tipoTitulo:
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vQdyF8rXp8cDiFe5sSFHirudIPXo64vqcHIA2HLiG8N57koP0MfBlJdsuv71kAuf--gRg4VI_wmbUWt/pub?gid=441187395&single=true&output=csv",
  provincia:
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vQdyF8rXp8cDiFe5sSFHirudIPXo64vqcHIA2HLiG8N57koP0MfBlJdsuv71kAuf--gRg4VI_wmbUWt/pub?gid=277162476&single=true&output=csv",
  pais: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQdyF8rXp8cDiFe5sSFHirudIPXo64vqcHIA2HLiG8N57koP0MfBlJdsuv71kAuf--gRg4VI_wmbUWt/pub?gid=1827568928&single=true&output=csv",
  tipoInstitucion:
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vQdyF8rXp8cDiFe5sSFHirudIPXo64vqcHIA2HLiG8N57koP0MfBlJdsuv71kAuf--gRg4VI_wmbUWt/pub?gid=1865739029&single=true&output=csv",
};

// ===============================
//  CARGA CSV → JSON
// ===============================

async function cargarTabla(url) {
  const response = await fetch(url);
  const csv = await response.text();
  const data = Papa.parse(csv, { header: true, skipEmptyLines: true }).data;
  return data.filter((row) => row.ID && row.ID.trim() !== "");
}

async function cargarDatos() {
  const [
    programas,
    instituciones,
    tipoTitulo,
    tipoInstitucion,
    provincia,
    pais,
  ] = await Promise.all([
    cargarTabla(urls.programas),
    cargarTabla(urls.instituciones),
    cargarTabla(urls.tipoTitulo),
    cargarTabla(urls.tipoInstitucion),
    cargarTabla(urls.provincia),
    cargarTabla(urls.pais),
  ]);

  return {
    programas,
    instituciones,
    tipoTitulo,
    tipoInstitucion,
    provincia,
    pais,
  };
}

// ===============================
//  POBLAR SELECTS
// ===============================

function poblarSelect(idSelect, tabla, campoNombre) {
  const select = document.getElementById(idSelect);
  if (!select) return;

  select.innerHTML = '<option value="">Seleccionar...</option>';

  const valores = [
    ...new Set(
      tabla.map((row) => row[campoNombre]).filter((v) => v && v.trim() !== ""),
    ),
  ];

  valores.sort().forEach((valor) => {
    const option = document.createElement("option");
    option.value = valor;
    option.textContent = valor;
    select.appendChild(option);
  });
}

// ===============================
//  FILTRADO
// ===============================

function filtrarProgramas() {
  let resultados = window.PROGRAMAS || [];

  const institucion = document
    .getElementById("select-institucion")
    .value.trim();
  const area = document.getElementById("select-area").value.trim();
  const orientacion = document
    .getElementById("select-orientacion")
    .value.trim();
  const modalidad = document.getElementById("select-modalidad").value.trim();
  const tipoTitulo = document
    .getElementById("select-tipo-de-programa")
    .value.trim();
  const palabras = document
    .getElementById("input-palabras")
    .value.trim()
    .toLowerCase();

  if (institucion)
    resultados = resultados.filter(
      (r) => r["Nombre completo Institución"] === institucion,
    );

  if (area)
    resultados = resultados.filter((r) => r["Área disciplinar"] === area);

  if (orientacion)
    resultados = resultados.filter(
      (r) => r["Orientación / enfoque"] === orientacion,
    );

  if (modalidad)
    resultados = resultados.filter((r) => r["Modalidad"] === modalidad);

  if (tipoTitulo)
    resultados = resultados.filter((r) => r["Tipo de Título"] === tipoTitulo);

  if (palabras)
    if (palabras) {
      // ===============================
      // ===============================
      // BÚSQUEDA POR PALABRA CLAVE (SOLO CAMPOS CLAVE)
      // ===============================
      if (palabras) {
        const palabra = palabras.toLowerCase();

        resultados = resultados.filter((r) => {
          const camposClave = [
            r["Nombre del Programa"],
            r["Área disciplinar"],
            r["Orientación / enfoque"],
            r["Modalidad"],
            r["Nombre completo Institución"],
          ]
            .filter(Boolean)
            .map((t) => t.toLowerCase());

          const coincideClave = camposClave.some((t) => {
            const palabrasCampo = t.split(/\W+/);
            return (
              palabrasCampo.includes(palabra) ||
              palabrasCampo.includes(palabra + "es")
            );
          });

          return coincideClave;
        });
      }
    }
  renderResultados(resultados);
}

function limpiarFiltros() {
  document.getElementById("select-institucion").value = "";
  document.getElementById("select-area").value = "";
  document.getElementById("select-orientacion").value = "";
  document.getElementById("select-modalidad").value = "";
  document.getElementById("select-tipo-de-programa").value = "";
  document.getElementById("input-palabras").value = "";

  // limpiar resultados
  document.getElementById("resultados-programas").innerHTML = "";

  // mostrar leyenda en el lugar correcto
  document.getElementById("leyenda-buscador").textContent =
    "Elegí uno o más filtros y hacé clic en Buscar.";
}

// ===============================
//  RENDER DE FICHAS
// ===============================

function renderResultados(lista) {
  const contenedor = document.getElementById("resultados-programas");
  contenedor.innerHTML = "";

  // Mensaje editorial de completitud
  if (lista.length > 0) {
    const aviso = document.createElement("div");
    aviso.className = "aviso-completitud";
    aviso.innerHTML = `${lista.length} programa${lista.length === 1 ? "" : "s"} publicado${lista.length === 1 ? "" : "s"}.`;
    contenedor.appendChild(aviso);
  }

  lista.forEach((programa) => {
    console.log(programa);
    const div = document.createElement("div");

    div.className = "program-item";
    div.setAttribute("data-id", programa["ID"]);
    div.innerHTML = `
     <div class="fichita-sello">
  ${programa["Nombre completo Institución"] || ""}
</div>

<div class="ficha-titulo">
  ${programa["Nombre del Programa"] || ""}
</div>




      <div class="item">
        <span class="label">Área:</span>
        <span class="valor">${programa["Área disciplinar"]}</span>
      </div>

 

      ${(() => {
        const o = (programa["Orientación / enfoque"] || "")
          .trim()
          .toLowerCase();
        return o && o !== "no tiene"
          ? `<div class="item">
               <span class="label">Orientación:</span>
               <span class="valor">${programa["Orientación / enfoque"]}</span>
             </div>`
          : "";
      })()}

      <div class="item item-btn">
        <span></span>
        <button class="btnFichaSecundaria" data-id="${programa["ID"]}">Ver más</button>
      </div>

      <div class="ficha-container"></div>
    `;

    contenedor.appendChild(div);
  });
}

// ===============================
//  GENERAR FICHA SECUNDARIA
// ===============================

function generarFicha(programa) {
  if (!programa) {
    return `
      <div class="ficha-secundaria">
        <p>No hay datos del programa.</p>
        <button class="cerrarFicha">Cerrar</button>
      </div>
    `;
  }

  // ===============================
  //  NUEVA LÓGICA DE LEYENDAS
  // ===============================

  const estado = programa["Estado del Programa"] || "";
  const infoAdicional = programa["Información adicional"];
  const fecha = programa["Fecha última recopilación"] || "";

  // Email sin mailto: se mostrará como texto clickeable que copia al portapapeles
  let linkMaestria = programa["Email de contacto"] || null;

  // Normalizar link oficial (solo URLs válidas)
  let linkSitio = programa["Link oficial"] || null;
  if (linkSitio && !linkSitio.startsWith("http")) {
    linkSitio = null;
  }

  let lineaLinks = "";

  const email = programa["Email de contacto"];
  const sitio = linkSitio; // este ya está normalizado arriba

  // Construir email copiable
  const emailHTML = email
    ? `<span class="email-copiable" data-email="${email}">${email}</span>`
    : "";

  // Construir link oficial si existe
  const sitioHTML = sitio
    ? `<a href="${sitio}" target="_blank">${sitio}</a>`
    : "";

  if (email && sitio) {
    lineaLinks = `Para consultas oficiales escribir a: ${emailHTML} o bien ${sitioHTML}.`;
  } else if (email) {
    lineaLinks = `Para consultas oficiales escribir a: ${emailHTML}.`;
  } else if (sitio) {
    lineaLinks = `Para consultas oficiales escribir a: ${sitioHTML}.`;
  }

  // LEYENDA 1 → cohorte no publicada
  if (estado === "No publicado") {
    return `
      <div class="ficha-secundaria ficha-cohorte" data-id="${programa["ID"]}">

        <div class="cohorte-no-publicada">
          La cohorte 2026 no está publicada.<br><br>
          ${lineaLinks ? lineaLinks + "<br><br>" : ""}
          Datos actualizados al: ${fecha}.
        </div>
        <button class="cerrarFicha">Cerrar</button>
      </div>
    `;
  }

  // LEYENDA 2 → Información adicional tiene texto
  if (infoAdicional && infoAdicional.trim() !== "") {
    return `
    
    <div class="ficha-secundaria ficha-cohorte" data-id="${programa["ID"]}">

      <div class="cohorte-no-publicada">
        La información detallada sobre este programa no se encuentra publicada.<br><br>
        ${lineaLinks ? lineaLinks + "<br><br>" : ""}
        Datos actualizados al: ${fecha}.
      </div>
      <button class="cerrarFicha">Cerrar</button>
    </div>
  `;
  }

  // ===============================
  //  FIN DE NUEVA LÓGICA
  // ===============================

  const acreditacion = programa["Acreditación Maestría"] || "-";
  const director = programa["Director/a"] || "-";
  const link = programa["Link oficial"] || null;

  const fechaInicio = programa["Fecha de inicio"] || "";
  const fechaInicioTexto = programa["Fecha de inicio texto"] || "";

  let fechaInicioFormateada = "";
  if (fechaInicio) {
    const normalizada = fechaInicio.replace(/-/g, "/");
    const partes = normalizada.split("/").map(Number);
    if (partes.length === 3) {
      const [dia, mes, anio] = partes;
      const fecha = new Date(anio, mes - 1, dia);
      if (!isNaN(fecha)) {
        fechaInicioFormateada = fecha.toLocaleDateString("es-AR", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        });
      }
    }
  }

  let valorInicio = fechaInicioFormateada || fechaInicioTexto || "No publicado";

  const tiposValidos = ["hasta", "desde", "no aplica"];
  const limpiarTipo = (valor) => {
    const t = (valor || "").trim().toLowerCase();
    return tiposValidos.includes(t) ? t : "";
  };

  const preTipo = limpiarTipo(programa["Preinscripción-Tipo"]);
  const preFecha = (programa["Preinscripción – Fecha / Período"] || "").trim();

  const insTipo = limpiarTipo(programa["Inscripción-Tipo"]);
  const insFecha = (programa["Inscripción – Fecha / Período"] || "").trim();

  const admTipo = limpiarTipo(programa["Admisión – Tipo"]);
  const admFecha = (programa["Admisión – Fecha / Período"] || "").trim();

  const armarCampo = (tipo, fecha) => {
    if (tipo === "no aplica") return "";
    return tipo && fecha ? `${tipo} ${fecha}` : fecha || tipo;
  };

  const pre = armarCampo(preTipo, preFecha);
  const ins = armarCampo(insTipo, insFecha);
  const adm = armarCampo(admTipo, admFecha);

  const tieneBloque4 = pre || ins || adm;

  return `
<div class="ficha-secundaria" data-id="${programa["ID"]}">

  <div class="encabezado">
    <div class="encabezado-izq">
      <div class="programa-nombre"><strong>${programa["Nombre del Programa"] || ""}</strong></div>
    </div>

    <div class="encabezado-der">
      <div class="sello-universidad">${programa["Nombre completo Institución"] || ""}</div>
    </div>
  </div>


  <!-- ========================= -->
  <!-- CONTENEDOR SUPERIOR (2) -->
  <!-- ========================= -->
  <div class="bloques-arriba">

    <!-- BLOQUE 1 -->
    ${
      acreditacion || director
        ? `
        <div class="bloque">
          <div class="item">
            <span class="label">Acreditación Coneau:</span>
            <span class="valor">${acreditacion || "-"}</span>
          </div>
          <div class="item">
            <span class="label">Director/a:</span>
            <span class="valor">${director || "-"}</span>
          </div>
        </div>
        `
        : ""
    }

    <!-- BLOQUE 2 -->
    ${
      programa["Duración"] || programa["Modalidad"]
        ? `
        <div class="bloque">
          <div class="item">
            <span class="label">Duración:</span>
            <span class="valor">${programa["Duración"] || "-"}</span>
          </div>
          <div class="item">
            <span class="label">Modalidad:</span>
            <span class="valor">
              ${
                programa["Modalidad"] && programa["Modalidad"].trim() !== ""
                  ? programa["Modalidad"]
                  : `No fue informada por la institución. Consultá al mail de Contacto`
              }
            </span>
          </div>
        </div>
        `
        : ""
    }

  </div> <!-- cierre bloques-arriba -->



  <!-- ========================= -->
  <!-- CONTENEDOR INFERIOR (3) -->
  <!-- ========================= -->
  <div class="bloques-abajo">

    <!-- BLOQUE 3 -->
    ${
      valorInicio
        ? `
        
        <div class="bloque bloque-inicio">
          <div class="item">
            <span class="label inicio-label">INICIO:</span>
            <span class="valor">${valorInicio}</span>
          </div>
        </div>
        `
        : ""
    }

    <!-- BLOQUE 4 (LÓGICA INTACTA) -->
    ${
      tieneBloque4
        ? `
        <div class="bloque">
          ${pre ? `<div class="item"><span class="label">Preinscripción:</span><span class="valor">${pre}</span></div>` : ""}
          ${ins ? `<div class="item"><span class="label">Inscripción:</span><span class="valor">${ins}</span></div>` : ""}
          ${adm ? `<div class="item"><span class="label">Admisión:</span><span class="valor">${adm}</span></div>` : ""}
        </div>
        `
        : ""
    }

    <!-- BLOQUE 5 -->
    ${
      programa["Email de contacto"] || programa["Link Maestría"] || link
        ? `
       <div class="bloque bloque-contacto">


          <div class="item">
  <span class="label">Contacto</span>
  <span class="valor">
    <span class="email-copiable" data-email="${programa["Email de contacto"] || ""}">
      ${programa["Email de contacto"] || "-"}
    </span>
  </span>
</div>


          ${
            programa["Link Maestría"]
              ? `
              <div class="item">
                <span class="label">Contacto maestría</span>
                <span class="valor">
                  <span class="email-copiable" data-email="${programa["Link Maestría"]}">
                    ${programa["Link Maestría"]}
                  </span>
                </span>
              </div>
              `
              : ""
          }

          <div class="item">
            <span class="label">Link oficial</span>
            <span class="valor">
              ${link ? `<a href="${link}" target="_blank">Ver sitio</a>` : "-"}
            </span>
          </div>

        </div>
        `
        : ""
    }

  </div> <!-- cierre bloques-abajo -->



  <div class="fundamentacion">
    <h3>Fundamentación</h3>
    ${programa["Fundamentación y Perfil"] || ""}
  </div>

  <div class="datos-actualizados">
    <span class="label">Datos actualizados al:</span>
    <span class="valor">${programa["Fecha última recopilación"] || ""}</span>
  </div>

  <button class="cerrarFicha">Cerrar</button>
</div>


`;
}

// ===============================
//  EVENTO GLOBAL: ABRIR / CERRAR FICHA
// ===============================

document.addEventListener("click", (e) => {
  // ======== ABRIR FICHA ========
  const btn = e.target.closest(".btnFichaSecundaria");
  if (btn) {
    const programaId = btn.dataset.id;

    // Encontrar la fichita por ID (selector estable)
    const programaRow = document.querySelector(
      `.program-item[data-id="${programaId}"]`,
    );

    if (programaRow) {
      programaRow.classList.add("ocultar-fichita");
    }

    // Limpiar contenedores internos
    document
      .querySelectorAll(".ficha-container")
      .forEach((c) => (c.innerHTML = ""));

    // Buscar datos del programa
    const programa = (window.PROGRAMAS || []).find(
      (p) => p["ID"] === programaId,
    );

    // Generar ficha secundaria
    const htmlFicha = generarFicha(programa);
    document.getElementById("ficha-detalle").innerHTML = htmlFicha;

    // Scroll suave
    document
      .getElementById("ficha-detalle")
      .scrollIntoView({ behavior: "smooth", block: "start" });

    return; // ← evita que siga evaluando el click
  }

  // ======== CERRAR FICHA ========
  if (e.target.classList.contains("cerrarFicha")) {
    const fichaSec = e.target.closest(".ficha-secundaria");
    if (!fichaSec) return;

    const programaId = fichaSec.dataset.id;

    // Encontrar la fichita por ID (selector estable)
    const programaRow = document.querySelector(
      `.program-item[data-id="${programaId}"]`,
    );

    // Animación de salida
    fichaSec.classList.add("fade-out");

    setTimeout(() => {
      fichaSec.remove();

      if (programaRow) {
        programaRow.classList.remove("ocultar-fichita");
      }
    }, 300);
  }
});

// ===============================
//  FUNCIÓN PARA POBLAR SELECTS
// ===============================
function poblarSelect(idSelect, datos, campo) {
  const select = document.getElementById(idSelect);

  // 1) Obtener valores únicos filtrando los que NO deben aparecer
  const valores = [
    ...new Set(
      datos
        .map((p) => (p[campo] || "").trim())
        .filter((v) => {
          const x = v.toLowerCase();
          return (
            x &&
            x !== "no tiene" &&
            x !== "no_tiene" &&
            x !== "-" &&
            x !== "ninguna" &&
            x !== "sin orientación" &&
            x !== "sin orientacion" &&
            x !== "no aplica" &&
            x !== "no posee" &&
            x !== "no corresponde" &&
            x !== "n/t"
          );
        }),
    ),
  ].sort();

  // 2) Limpiar el select
  select.innerHTML = `<option value=""></option>`;

  // 3) Agregar opciones válidas
  valores.forEach((v) => {
    select.innerHTML += `<option value="${v}">${v}</option>`;
  });
}

// ===============================
//  INICIALIZACIÓN
// ===============================
async function inicializar() {
  const datos = await cargarDatos();

  window.PROGRAMAS = datos.programas;

  // Selects desde TABLAS AUXILIARES
  poblarSelect(
    "select-institucion",
    datos.instituciones,
    "Nombre completo Institución",
  );
  poblarSelect("select-tipo-de-programa", datos.tipoTitulo, "Tipo de Título");

  // Estos siguen saliendo de PROGRAMAS (no tienen tabla auxiliar)
  poblarSelect("select-area", window.PROGRAMAS, "Área disciplinar");
  poblarSelect("select-orientacion", window.PROGRAMAS, "Orientación / enfoque");
  poblarSelect("select-modalidad", window.PROGRAMAS, "Modalidad");

  // limpiar resultados y mostrar leyenda en el buscador
  document.getElementById("resultados-programas").innerHTML = "";
  document.getElementById("leyenda-buscador").textContent =
    "Elegí uno o más filtros y hacé clic en Buscar.";
}

document.addEventListener("DOMContentLoaded", inicializar);

// ===============================
//  BOTONES DEL BUSCADOR
// ===============================

document.getElementById("btn-buscar").addEventListener("click", () => {
  filtrarProgramas();
});

document.getElementById("btn-limpiar").addEventListener("click", () => {
  limpiarFiltros();
});

// === EMAIL COPIABLE ===
document.addEventListener("click", (e) => {
  const span = e.target.closest(".email-copiable");
  if (!span) return;

  const email = span.dataset.email;
  navigator.clipboard.writeText(email);

  const toast = document.getElementById("toast");

  // 🔥 PRIMERO: decidir estilo del toast
  if (span.classList.contains("bloque5-copiable")) {
    toast.classList.add("toast-bloque5");
  } else {
    toast.classList.remove("toast-bloque5");
  }

  // 🔥 DESPUÉS: posicionarlo y mostrarlo
  const rect = span.getBoundingClientRect();
  toast.style.top = `${rect.top - 30 + window.scrollY}px`;
  toast.style.left = `${rect.left + window.scrollX}px`;

  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 2000);
});
