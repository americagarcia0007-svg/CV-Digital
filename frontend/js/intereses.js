
const formIntereses = document.getElementById("formIntereses");
const listaIntereses = document.getElementById("listaIntereses");
const mensajeIntereses = document.getElementById("mensajeIntereses");
const btnGuardar = document.getElementById("btnGuardar");

const categoria = document.getElementById("categoria");
const interes = document.getElementById("interes");
const interesPersonalizado = document.getElementById("interesPersonalizado");

let interesEditando = null;

// OPCIONES DE INTERESES
const opcionesIntereses = {
    "Profesional": [
        "Emprendimiento",
        "Desarrollo profesional",
        "Investigación",
        "Trabajo en equipo",
        "Gestión de proyectos"
    ],

    "Académica": [
        "Ciencia",
        "Matemáticas",
        "Educación",
        "Investigación académica",
        "Aprendizaje de idiomas"
    ],

    "Personal": [
        "Lectura",
        "Viajes",
        "Voluntariado",
        "Desarrollo personal",
        "Cultura"
    ],

    "Tecnológica": [
        "Programación",
        "Inteligencia artificial",
        "Robótica",
        "Ciberseguridad",
        "Videojuegos",
        "Desarrollo de aplicaciones"
    ],

    "Artística": [
        "Fotografía",
        "Música",
        "Dibujo",
        "Diseño",
        "Escritura"
    ],

    "Deportiva": [
        "Fútbol",
        "Natación",
        "Ciclismo",
        "Atletismo",
        "Acondicionamiento físico"
    ],

    "Otra": [
        "Otro interés"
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
    interes.innerHTML = '<option value="">Selecciona un interés</option>';

    const opciones = opcionesIntereses[categoria.value] || [];

    opciones.forEach(opcion => {
        const elemento = document.createElement("option");
        elemento.value = opcion;
        elemento.textContent = opcion;
        interes.appendChild(elemento);
    });
});

// CONSULTAR INTERESES
async function cargarIntereses() {
    try {
        const token = localStorage.getItem("token");

        const result = await apiRequest(
            "/api/interests",
            "GET",
            null,
            token
        );

        mostrarIntereses(result.records || []);

    } catch (error) {
        listaIntereses.textContent = error.message;
    }
}

// MOSTRAR INTERESES
function mostrarIntereses(registros) {
    listaIntereses.innerHTML = "";

    if (registros.length === 0) {
        listaIntereses.innerHTML =
            "<p>Aún no tienes intereses registrados.</p>";
        return;
    }

    registros.forEach(registro => {
        const tarjeta = document.createElement("article");

        tarjeta.innerHTML = `
            <h3>${escaparHTML(registro.name)}</h3>

            <p><strong>Categoría:</strong>
                ${escaparHTML(registro.category)}
            </p>

            <button type="button" class="btnEditar" data-id="${escaparHTML(registro.id)}">
                Editar
            </button>

            <button type="button" class="btnEliminar" data-id="${escaparHTML(registro.id)}">
                Eliminar
            </button>
        `;

        listaIntereses.appendChild(tarjeta);
    });
}

// GUARDAR O ACTUALIZAR INTERÉS
formIntereses.addEventListener("submit", async (e) => {
    e.preventDefault();

    const datos = {
        category: categoria.value,
        name: interesPersonalizado.value.trim() || interes.value
    };

    if (!datos.name) {
        mensajeIntereses.textContent = "Selecciona o escribe un interés.";
        return;
    }

    try {
        const token = localStorage.getItem("token");

        let result;

        if (interesEditando) {
            result = await apiRequest(
                `/api/interests/${interesEditando}`,
                "PUT",
                datos,
                token
            );
        } else {
            result = await apiRequest(
                "/api/interests",
                "POST",
                datos,
                token
            );
        }

        mensajeIntereses.textContent =
            result.message || "Interés guardado correctamente.";

        formIntereses.reset();
        interes.innerHTML = '<option value="">Selecciona un interés</option>';

        interesEditando = null;
        btnGuardar.textContent = "Guardar interés";

        await cargarIntereses();

    } catch (error) {
        mensajeIntereses.textContent = error.message;
    }
});

// EDITAR Y ELIMINAR INTERESES
listaIntereses.addEventListener("click", async (e) => {
    const id = e.target.dataset.id;

    if (!id) return;

    const token = localStorage.getItem("token");

    // EDITAR
    if (e.target.classList.contains("btnEditar")) {
        try {
            const result = await apiRequest(
                "/api/interests",
                "GET",
                null,
                token
            );

            const registro = (result.records || []).find(item => item.id === id);

            if (!registro) return;

            categoria.value = registro.category;
            categoria.dispatchEvent(new Event("change"));

            if (opcionesIntereses[registro.category]?.includes(registro.name)) {
                interes.value = registro.name;
                interesPersonalizado.value = "";
            } else {
                interesPersonalizado.value = registro.name;
            }

            interesEditando = id;
            btnGuardar.textContent = "Actualizar interés";
            mensajeIntereses.textContent = "Editando interés.";

            window.scrollTo({ top: 0, behavior: "smooth" });

        } catch (error) {
            mensajeIntereses.textContent = error.message;
        }
    }

    // ELIMINAR
    if (e.target.classList.contains("btnEliminar")) {
        if (!confirm("¿Estás seguro de eliminar este interés?")) {
            return;
        }

        try {
            const result = await apiRequest(
                `/api/interests/${id}`,
                "DELETE",
                null,
                token
            );

            mensajeIntereses.textContent =
                result.message || "Interés eliminado correctamente.";

            if (interesEditando === id) {
                formIntereses.reset();
                interes.innerHTML = '<option value="">Selecciona un interés</option>';
                interesEditando = null;
                btnGuardar.textContent = "Guardar interés";
            }

            await cargarIntereses();

        } catch (error) {
            mensajeIntereses.textContent = error.message;
        }
    }
});

// CANCELAR EDICIÓN AL LIMPIAR EL FORMULARIO
formIntereses.addEventListener("reset", () => {
    interesEditando = null;
    btnGuardar.textContent = "Guardar interés";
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
async function iniciarIntereses() {
    const usuario = await obtenerUsuario();

    if (!usuario) {
        window.location.href = "../index.html";
        return;
    }

    await cargarIntereses();
}

iniciarIntereses();
