
 // ELEMENTOS DE LA INTERFAZ
const pantallaAcceso = document.getElementById("pantallaAcceso");
const panelPrincipal = document.getElementById("panelPrincipal");

const login = document.getElementById("login");
const registro = document.getElementById("registro");
const mensaje = document.getElementById("mensaje");

const nombreUsuario = document.getElementById("nombreUsuario");
const menuUsuario = document.getElementById("menuUsuario");

// MOSTRAR PANEL PRINCIPAL
function mostrarPanel(usuario) {
    pantallaAcceso.classList.add("oculto");
    panelPrincipal.classList.remove("oculto");

    nombreUsuario.textContent = usuario.username;
}

// MOSTRAR PANTALLA DE ACCESO
function mostrarAcceso() {
    panelPrincipal.classList.add("oculto");
    pantallaAcceso.classList.remove("oculto");
}

// CAMBIAR ENTRE LOGIN Y REGISTRO
document.getElementById("mostrarRegistro").addEventListener("click", (e) => {
    e.preventDefault();

    login.classList.add("oculto");
    registro.classList.remove("oculto");
    mensaje.textContent = "";
});

document.getElementById("mostrarLogin").addEventListener("click", (e) => {
    e.preventDefault();

    registro.classList.add("oculto");
    login.classList.remove("oculto");
    mensaje.textContent = "";
});

// REGISTRAR USUARIO
document.getElementById("formRegistro").addEventListener("submit", async (e) => {
    e.preventDefault();

    mensaje.textContent = "Registrando cuenta...";

    try {
        const result = await registrarUsuario(
            document.getElementById("registerUsername").value,
            document.getElementById("registerEmail").value,
            document.getElementById("registerPhone").value,
            document.getElementById("registerPassword").value
        );

        mostrarPanel(result.user);

    } catch (error) {
        mensaje.textContent = error.message;
    }
});

// INICIAR SESION
document.getElementById("formLogin").addEventListener("submit", async (e) => {
    e.preventDefault();

    mensaje.textContent = "Iniciando sesión...";

    try {
        const result = await iniciarSesion(
            document.getElementById("loginEmail").value,
            document.getElementById("loginPassword").value
        );

        mostrarPanel(result.user);

    } catch (error) {
        mensaje.textContent = error.message;
    }
});

// ABRIR Y CERRAR MENU
document.getElementById("btnMenu").addEventListener("click", () => {
    menuUsuario.classList.toggle("oculto");
});

// IR AL PERFIL
document.getElementById("btnPerfil").addEventListener("click", () => {
    window.location.href = "pages/perfil.html";
});

// ENTRAR A UN MODULO
document.querySelectorAll(".tarjeta-modulo").forEach((tarjeta) => {
    tarjeta.addEventListener("click", () => {

        const modulo = tarjeta.dataset.modulo;

        const rutas = {
            "Perfil": "pages/perfil.html",
            "Formación académica": "pages/formacion.html",
            "Formación extracurricular": "pages/extracurricular.html",
            "Experiencia laboral": "pages/experiencia.html",
            "Proyectos": "pages/proyectos.html",
            "Habilidades": "pages/habilidades.html",
            "Intereses": "pages/intereses.html",
            "Mi CV": "pages/mi-cv.html"
        };

        if (rutas[modulo]) {
            window.location.href = rutas[modulo];
        }
    });
});

// VOLVER AL PANEL
document.getElementById("btnVolver").addEventListener("click", () => {
    document.getElementById("vistaModulo").classList.add("oculto");
    document.getElementById("menuModulos").classList.remove("oculto");
});

// CERRAR SESION
document.getElementById("btnCerrarSesion").addEventListener("click", async () => {
    await cerrarSesion();

    mostrarAcceso();

    login.classList.remove("oculto");
    registro.classList.add("oculto");

    menuUsuario.classList.add("oculto");

    document.getElementById("formLogin").reset();
    mensaje.textContent = "";
});

// COMPROBAR SESION AL ABRIR LA APLICACION
async function comprobarSesion() {
    const usuario = await obtenerUsuario();

    if (usuario) {
        mostrarPanel(usuario);
    } else {
        mostrarAcceso();
    }
}

comprobarSesion();
