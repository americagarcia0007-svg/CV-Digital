
const formHabilidades = document.getElementById("formHabilidades");
const listaHabilidades = document.getElementById("listaHabilidades");
const mensajeHabilidades = document.getElementById("mensajeHabilidades");
const btnGuardar = document.getElementById("btnGuardar");

const categoria = document.getElementById("categoria");
const habilidad = document.getElementById("habilidad");
const habilidadPersonalizada = document.getElementById("habilidadPersonalizada");

let habilidadEditando = null;

// OPCIONES DE HABILIDADES
const opcionesHabilidades = {
    "Técnica": [
        "Programación",
        "Bases de datos",
        "Desarrollo web",
        "Desarrollo móvil",
        "Diseño de interfaces",
        "Análisis de datos",
        "Redes",
        "Ciberseguridad",
        "Inteligencia artificial"
    ],

    "Personal": [
        "Comunicación",
        "Trabajo en equipo",
        "Liderazgo",
        "Empatía",
        "Creatividad",
        "Pensamiento crítico",
        "Resolución de problemas",
        "Adaptabilidad",
        "Organización"
    ]
};

// ESCAPAR TEXTO PARA MOSTRARLO EN HTML
function escaparHTML(texto) {
    return String(texto || "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caracter]);
}

// ACTUALIZAR OPCIONES SEGÚN CATEGORÍA
categoria.addEventListener("change", () => {
    habilidad.innerHTML = '<option value="">Selecciona una habilidad</option>';

    const opciones = opcionesHabilidades[categoria.value] || [];

    opciones.forEach(opcion => {
        const elemento = document.createElement("option");
        elemento.value = opcion;
        elemento.textContent = opcion;
        habilidad.appendChild(elemento);
    });
});

// CONSULTAR HABILIDADES
async function cargarHabilidades() {
    try {
        const token = localStorage.getItem("token");

        const result = await apiRequest(
            "/api/skills",
            "GET",
            null,
            token
        );

        mostrarHabilidades(result.records || []);

    } catch (error) {
        listaHabilidades.textContent = error.message;
    }
}

// MOSTRAR HABILIDADES
function mostrarHabilidades(registros) {
    listaHabilidades.innerHTML = "";

    if (registros.length === 0) {
        listaHabilidades.innerHTML =
            "<p>Aún no tienes habilidades registradas.</p>";
        return;
    }

    registros.forEach(registro => {
        const tarjeta = document.createElement("article");

        tarjeta.innerHTML = `
            <h3>${escaparHTML(registro.name)}</h3>

            <p><strong>Categoría:</strong>
                ${escaparHTML(registro.category)}
            </p>

            <p><strong>Descripción:</strong>
                ${escaparHTML(registro.description || "Sin descripción")}
            </p>

            <button type="button" class="btnEditar" data-id="${escaparHTML(registro.id)}">
                Editar
            </button>

            <button type="button" class="btnEliminar" data-id="${escaparHTML(registro.id)}">
                Eliminar
            </button>
        `;

        listaHabilidades.appendChild(tarjeta);
    });
}

// GUARDAR O ACTUALIZAR HABILIDAD
formHabilidades.addEventListener("submit", async (e) => {
    e.preventDefault();

    const datos = {
        category: categoria.value,
        name: habilidadPersonalizada.value.trim() || habilidad.value,
        description: document.getElementById("descripcion").value.trim()
    };

    if (!datos.name) {
        mensajeHabilidades.textContent = "Selecciona o escribe una habilidad.";
        return;
    }

    try {
        const token = localStorage.getItem("token");

        let result;

        if (habilidadEditando) {
            result = await apiRequest(
                `/api/skills/${habilidadEditando}`,
                "PUT",
                datos,
                token
            );
        } else {
            result = await apiRequest(
                "/api/skills",
                "POST",
                datos,
                token
            );
        }

        mensajeHabilidades.textContent =
            result.message || "Habilidad guardada correctamente.";

        formHabilidades.reset();
        habilidad.innerHTML = '<option value="">Primero selecciona una categoría</option>';

        habilidadEditando = null;
        btnGuardar.textContent = "Guardar habilidad";

        await cargarHabilidades();

    } catch (error) {
        mensajeHabilidades.textContent = error.message;
    }
});

// EDITAR Y ELIMINAR HABILIDADES
listaHabilidades.addEventListener("click", async (e) => {
    const id = e.target.dataset.id;

    if (!id) return;

    const token = localStorage.getItem("token");

    // EDITAR
    if (e.target.classList.contains("btnEditar")) {
        try {
            const result = await apiRequest(
                "/api/skills",
                "GET",
                null,
                token
            );

            const registro = (result.records || []).find(item => item.id === id);

            if (!registro) return;

            categoria.value = registro.category;
            categoria.dispatchEvent(new Event("change"));

            if (opcionesHabilidades[registro.category]?.includes(registro.name)) {
                habilidad.value = registro.name;
                habilidadPersonalizada.value = "";
            } else {
                habilidadPersonalizada.value = registro.name;
            }

            document.getElementById("descripcion").value = registro.description || "";

            habilidadEditando = id;
            btnGuardar.textContent = "Actualizar habilidad";
            mensajeHabilidades.textContent = "Editando habilidad.";

            window.scrollTo({ top: 0, behavior: "smooth" });

        } catch (error) {
            mensajeHabilidades.textContent = error.message;
        }
    }

    // ELIMINAR
    if (e.target.classList.contains("btnEliminar")) {
        if (!confirm("¿Estás seguro de eliminar esta habilidad?")) {
            return;
        }

        try {
            const result = await apiRequest(
                `/api/skills/${id}`,
                "DELETE",
                null,
                token
            );

            mensajeHabilidades.textContent =
                result.message || "Habilidad eliminada correctamente.";

            if (habilidadEditando === id) {
                formHabilidades.reset();
                habilidad.innerHTML = '<option value="">Primero selecciona una categoría</option>';
                habilidadEditando = null;
                btnGuardar.textContent = "Guardar habilidad";
            }

            await cargarHabilidades();

        } catch (error) {
            mensajeHabilidades.textContent = error.message;
        }
    }
});

// CANCELAR EDICIÓN AL LIMPIAR EL FORMULARIO
formHabilidades.addEventListener("reset", () => {
    habilidadEditando = null;
    btnGuardar.textContent = "Guardar habilidad";
});

// VOLVER AL PANEL
document.getElementById("btnVolver").addEventListener("click", () => {
    window.location.href = "../index.html";
});

// CERRAR SESIÓN
document.getElementById("btnCerrarSesion").addEventListener("click", async () => {
    await cerrarSesion();
    window.location.href = "../index.html";
});

// INICIAR MÓDULO
async function iniciarHabilidades() {
    const usuario = await obtenerUsuario();

    if (!usuario) {
        window.location.href = "../index.html";
        return;
    }

    await cargarHabilidades();
}

iniciarHabilidades();
