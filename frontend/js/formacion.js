
const formFormacion = document.getElementById("formFormacion");
const listaFormacion = document.getElementById("listaFormacion");
const mensajeFormacion = document.getElementById("mensajeFormacion");
const btnGuardar = document.getElementById("btnGuardar");

let formacionEditando = null;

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

// CONSULTAR FORMACIONES
async function cargarFormaciones() {
    try {
        const token = localStorage.getItem("token");

        const result = await apiRequest(
            "/api/academic",
            "GET",
            null,
            token
        );

        mostrarFormaciones(result.records || []);

    } catch (error) {
        listaFormacion.textContent = error.message;
    }
}

// MOSTRAR FORMACIONES
function mostrarFormaciones(registros) {
    listaFormacion.innerHTML = "";

    if (registros.length === 0) {
        listaFormacion.innerHTML = "<p>Aún no tienes estudios registrados.</p>";
        return;
    }

    registros.forEach(registro => {
        const tarjeta = document.createElement("article");

        tarjeta.innerHTML = `
            <h3>${escaparHTML(registro.level)}</h3>
            <p><strong>Institución:</strong> ${escaparHTML(registro.institution)}</p>
            <p><strong>Inicio:</strong> ${escaparHTML(registro.start_date || "No especificado")}</p>
            <p><strong>Finalización:</strong> ${escaparHTML(registro.end_date || "No especificada")}</p>
            <p><strong>Descripción:</strong> ${escaparHTML(registro.description || "Sin descripción")}</p>

            <button type="button" class="btnEditar" data-id="${escaparHTML(registro.id)}">
                Editar
            </button>

            <button type="button" class="btnEliminar" data-id="${escaparHTML(registro.id)}">
                Eliminar
            </button>
        `;

        listaFormacion.appendChild(tarjeta);
    });
}

// GUARDAR O ACTUALIZAR FORMACIÓN
formFormacion.addEventListener("submit", async (e) => {
    e.preventDefault();

    const datos = {
        level: document.getElementById("nivel").value,
        institution: document.getElementById("institucion").value,
        start_date: document.getElementById("fechaInicio").value,
        end_date: document.getElementById("fechaFin").value,
        description: document.getElementById("descripcion").value
    };

    try {
        const token = localStorage.getItem("token");

        let result;

        if (formacionEditando) {
            result = await apiRequest(
                `/api/academic/${formacionEditando}`,
                "PUT",
                datos,
                token
            );
        } else {
            result = await apiRequest(
                "/api/academic",
                "POST",
                datos,
                token
            );
        }

        mensajeFormacion.textContent = result.message || "Formación guardada correctamente.";

        formFormacion.reset();
        formacionEditando = null;
        btnGuardar.textContent = "Guardar formación";

        await cargarFormaciones();

    } catch (error) {
        mensajeFormacion.textContent = error.message;
    }
});

// EDITAR O ELIMINAR REGISTROS
listaFormacion.addEventListener("click", async (e) => {
    const id = e.target.dataset.id;

    if (!id) return;

    const token = localStorage.getItem("token");

    // EDITAR
    if (e.target.classList.contains("btnEditar")) {
        try {
            const result = await apiRequest(
                "/api/academic",
                "GET",
                null,
                token
            );

            const registro = (result.records || []).find(item => item.id === id);

            if (!registro) return;

            document.getElementById("nivel").value = registro.level;
            document.getElementById("institucion").value = registro.institution;
            document.getElementById("fechaInicio").value = registro.start_date || "";
            document.getElementById("fechaFin").value = registro.end_date || "";
            document.getElementById("descripcion").value = registro.description || "";

            formacionEditando = id;
            btnGuardar.textContent = "Actualizar formación";
            mensajeFormacion.textContent = "Editando registro.";

            window.scrollTo({ top: 0, behavior: "smooth" });

        } catch (error) {
            mensajeFormacion.textContent = error.message;
        }
    }

    // ELIMINAR
    if (e.target.classList.contains("btnEliminar")) {
        if (!confirm("¿Estás seguro de eliminar esta formación?")) {
            return;
        }

        try {
            const result = await apiRequest(
                `/api/academic/${id}`,
                "DELETE",
                null,
                token
            );

            mensajeFormacion.textContent = result.message || "Registro eliminado.";

            if (formacionEditando === id) {
                formFormacion.reset();
                formacionEditando = null;
                btnGuardar.textContent = "Guardar formación";
            }

            await cargarFormaciones();

        } catch (error) {
            mensajeFormacion.textContent = error.message;
        }
    }
});

// CANCELAR EDICIÓN AL LIMPIAR EL FORMULARIO
formFormacion.addEventListener("reset", () => {
    formacionEditando = null;
    btnGuardar.textContent = "Guardar formación";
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
async function iniciarFormacion() {
    const usuario = await obtenerUsuario();

    if (!usuario) {
        window.location.href = "../index.html";
        return;
    }

    await cargarFormaciones();
}

iniciarFormacion();
