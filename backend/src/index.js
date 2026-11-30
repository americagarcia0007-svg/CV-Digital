
// CONFIGURACION
const ITERATIONS = 100000;
const SESSION_DURATION = 7 * 24 * 60 * 60;

// RESPUESTA JSON
function response(data, status = 200, corsHeaders = {}) {
    return Response.json(data, {
        status,
        headers: corsHeaders
    });
}

// CONVERTIR BYTES A HEXADECIMAL
function toHex(bytes) {
    return Array.from(bytes)
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");
}

// GENERAR TEXTO ALEATORIO SEGURO
function randomHex(length = 32) {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    return toHex(bytes);
}

// GENERAR HASH SHA-256
async function sha256(value) {
    const data = new TextEncoder().encode(value);
    const hash = await crypto.subtle.digest("SHA-256", data);
    return toHex(new Uint8Array(hash));
}

// GENERAR HASH DE CONTRASEÑA CON PBKDF2
async function hashPassword(password, salt) {
    const encoder = new TextEncoder();

    const key = await crypto.subtle.importKey(
        "raw",
        encoder.encode(password),
        "PBKDF2",
        false,
        ["deriveBits"]
    );

    const result = await crypto.subtle.deriveBits(
        {
            name: "PBKDF2",
            salt: encoder.encode(salt),
            iterations: ITERATIONS,
            hash: "SHA-256"
        },
        key,
        256
    );

    return toHex(new Uint8Array(result));
}

// COMPARAR HASHES SIN DETENERSE EN EL PRIMER CARACTER DIFERENTE
function compareHashes(a, b) {
    if (a.length !== b.length) return false;

    let result = 0;

    for (let i = 0; i < a.length; i++) {
        result |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }

    return result === 0;
}

// CREAR SESION
async function createSession(env, userId) {
    const token = randomHex(32);
    const tokenHash = await sha256(token);
    const expiresAt = Math.floor(Date.now() / 1000) + SESSION_DURATION;

    await env.DB.prepare(
        "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)"
    ).bind(tokenHash, userId, expiresAt).run();

    return token;
}

// OBTENER TOKEN DE AUTORIZACION
function getToken(request) {
    const authorization = request.headers.get("Authorization");

    if (!authorization || !authorization.startsWith("Bearer ")) {
        return null;
    }

    return authorization.substring(7).trim();
}

// SERVIDOR PRINCIPAL
export default {
    async fetch(request, env) {
        const corsHeaders = {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",            
            "Access-Control-Allow-Headers": "Content-Type, Authorization"
        };

        if (request.method === "OPTIONS") {
            return new Response(null, { headers: corsHeaders });
        }

        const url = new URL(request.url);
        const path = url.pathname;

        try {

            // COMPROBAR SERVIDOR Y BASE DE DATOS
            if (path === "/api/health" && request.method === "GET") {
                await env.DB.prepare("SELECT 1").first();

                return response({
                    status: "ok",
                    database: "connected"
                }, 200, corsHeaders);
            }

            // REGISTRO
            if (path === "/api/register" && request.method === "POST") {
                const data = await request.json();

                const username = String(data.username || "").trim();
                const email = String(data.email || "").trim().toLowerCase();
                const phone = String(data.phone || "").trim();
                const password = String(data.password || "");

                if (!username || !email || !password) {
                    return response({
                        error: "Completa los campos obligatorios"
                    }, 400, corsHeaders);
                }

                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                    return response({
                        error: "El correo electrónico no es válido"
                    }, 400, corsHeaders);
                }

                if (password.length < 8) {
                    return response({
                        error: "La contraseña debe tener al menos 8 caracteres"
                    }, 400, corsHeaders);
                }

                const existingUser = await env.DB.prepare(
                    "SELECT id FROM users WHERE email = ?"
                ).bind(email).first();

                if (existingUser) {
                    return response({
                        error: "Este correo ya está registrado"
                    }, 409, corsHeaders);
                }

                const userId = crypto.randomUUID();
                const salt = randomHex(16);
                const passwordHash = await hashPassword(password, salt);

                await env.DB.prepare(
                    `INSERT INTO users
                    (id, username, email, phone, password_hash)
                    VALUES (?, ?, ?, ?, ?)`
                ).bind(
                    userId,
                    username,
                    email,
                    phone || null,
                    `${salt}:${ITERATIONS}:${passwordHash}`
                ).run();

                await env.DB.prepare(
                    "INSERT INTO profiles (user_id, phone) VALUES (?, ?)"
                ).bind(userId, phone || null).run();

                const token = await createSession(env, userId);

                return response({
                    message: "Cuenta creada correctamente",
                    token,
                    user: {
                        id: userId,
                        username,
                        email,
                        phone
                    }
                }, 201, corsHeaders);
            }

            // INICIO DE SESION
            if (path === "/api/login" && request.method === "POST") {
                const data = await request.json();

                const email = String(data.email || "").trim().toLowerCase();
                const password = String(data.password || "");

                if (!email || !password) {
                    return response({
                        error: "Ingresa tu correo y contraseña"
                    }, 400, corsHeaders);
                }

                const user = await env.DB.prepare(
                    `SELECT id, username, email, phone, password_hash
                    FROM users WHERE email = ?`
                ).bind(email).first();

                if (!user) {
                    return response({
                        error: "Correo o contraseña incorrectos"
                    }, 401, corsHeaders);
                }

                const [salt, iterations, storedHash] =
                    user.password_hash.split(":");

                const calculatedHash = await hashPassword(password, salt);

                if (
                    Number(iterations) !== ITERATIONS ||
                    !compareHashes(calculatedHash, storedHash)
                ) {
                    return response({
                        error: "Correo o contraseña incorrectos"
                    }, 401, corsHeaders);
                }

                const token = await createSession(env, user.id);

                return response({
                    message: "Inicio de sesión correcto",
                    token,
                    user: {
                        id: user.id,
                        username: user.username,
                        email: user.email,
                        phone: user.phone
                    }
                }, 200, corsHeaders);
            }

            // CONSULTAR USUARIO CON SESION ACTIVA
            if (path === "/api/me" && request.method === "GET") {
                const token = getToken(request);

                if (!token) {
                    return response({
                        error: "No has iniciado sesión"
                    }, 401, corsHeaders);
                }

                const tokenHash = await sha256(token);

                const session = await env.DB.prepare(
                    `SELECT users.id, users.username, users.email,
                    users.phone, sessions.expires_at
                    FROM sessions
                    INNER JOIN users ON users.id = sessions.user_id
                    WHERE sessions.token_hash = ?`
                ).bind(tokenHash).first();

                if (!session || session.expires_at <= Math.floor(Date.now() / 1000)) {
                    if (session) {
                        await env.DB.prepare(
                            "DELETE FROM sessions WHERE token_hash = ?"
                        ).bind(tokenHash).run();
                    }

                    return response({
                        error: "La sesión no es válida o ha expirado"
                    }, 401, corsHeaders);
                }

                return response({
                    user: {
                        id: session.id,
                        username: session.username,
                        email: session.email,
                        phone: session.phone
                    }
                }, 200, corsHeaders);
            }


            // CONSULTAR PERFIL
if (path === "/api/profile" && request.method === "GET") {
    const token = getToken(request);

    if (!token) {
        return response({ error: "No has iniciado sesión" }, 401, corsHeaders);
    }

    const tokenHash = await sha256(token);

    const session = await env.DB.prepare(
        "SELECT user_id, expires_at FROM sessions WHERE token_hash = ?"
    ).bind(tokenHash).first();

    if (!session || session.expires_at <= Math.floor(Date.now() / 1000)) {
        if (session) {
            await env.DB.prepare(
                "DELETE FROM sessions WHERE token_hash = ?"
            ).bind(tokenHash).run();
        }

        return response({ error: "La sesión no es válida o ha expirado" }, 401, corsHeaders);
    }

    const profile = await env.DB.prepare(
        `SELECT users.username, users.email,
        profiles.phone, profiles.curp
        FROM users
        INNER JOIN profiles ON profiles.user_id = users.id
        WHERE users.id = ?`
    ).bind(session.user_id).first();

    return response({ profile }, 200, corsHeaders);
}

// ACTUALIZAR PERFIL
if (path === "/api/profile" && request.method === "POST") {
    const token = getToken(request);

    if (!token) {
        return response({ error: "No has iniciado sesión" }, 401, corsHeaders);
    }

    const tokenHash = await sha256(token);

    const session = await env.DB.prepare(
        "SELECT user_id, expires_at FROM sessions WHERE token_hash = ?"
    ).bind(tokenHash).first();

    if (!session || session.expires_at <= Math.floor(Date.now() / 1000)) {
        if (session) {
            await env.DB.prepare(
                "DELETE FROM sessions WHERE token_hash = ?"
            ).bind(tokenHash).run();
        }

        return response({ error: "La sesión no es válida o ha expirado" }, 401, corsHeaders);
    }

    const data = await request.json();

    const phone = String(data.phone || "").trim();
    const curp = String(data.curp || "").trim().toUpperCase();

    await env.DB.prepare(
        "UPDATE profiles SET phone = ?, curp = ? WHERE user_id = ?"
    ).bind(phone || null, curp || null, session.user_id).run();

    await env.DB.prepare(
        "UPDATE users SET phone = ? WHERE id = ?"
    ).bind(phone || null, session.user_id).run();

    return response({
        message: "Perfil actualizado correctamente"
    }, 200, corsHeaders);
}



// FORMACION ACADEMICA
const academicMatch = path.match(/^\/api\/academic\/([^/]+)$/);

if (
    (path === "/api/academic" || academicMatch) &&
    ["GET", "POST", "PUT", "DELETE"].includes(request.method)
) {
    // VALIDAR SESION
    const token = getToken(request);

    if (!token) {
        return response({
            error: "No has iniciado sesión"
        }, 401, corsHeaders);
    }

    const tokenHash = await sha256(token);

    const session = await env.DB.prepare(
        "SELECT user_id, expires_at FROM sessions WHERE token_hash = ?"
    ).bind(tokenHash).first();

    if (!session || session.expires_at <= Math.floor(Date.now() / 1000)) {
        if (session) {
            await env.DB.prepare(
                "DELETE FROM sessions WHERE token_hash = ?"
            ).bind(tokenHash).run();
        }

        return response({
            error: "La sesión no es válida o ha expirado"
        }, 401, corsHeaders);
    }

    const userId = session.user_id;

    // CONSULTAR FORMACIONES
    if (path === "/api/academic" && request.method === "GET") {
        const records = await env.DB.prepare(
            `SELECT id, level, institution, start_date, end_date, description
             FROM academic_records
             WHERE user_id = ?
             ORDER BY start_date DESC`
        ).bind(userId).all();

        return response({
            records: records.results
        }, 200, corsHeaders);
    }

    // REGISTRAR FORMACION
    if (path === "/api/academic" && request.method === "POST") {
        const data = await request.json();

        const level = String(data.level || "").trim();
        const institution = String(data.institution || "").trim();
        const startDate = String(data.start_date || "").trim();
        const endDate = String(data.end_date || "").trim();
        const description = String(data.description || "").trim();

        if (!level || !institution) {
            return response({
                error: "El nivel educativo y la institución son obligatorios"
            }, 400, corsHeaders);
        }

        const id = crypto.randomUUID();

        await env.DB.prepare(
            `INSERT INTO academic_records
            (id, user_id, level, institution, start_date, end_date, description)
            VALUES (?, ?, ?, ?, ?, ?, ?)`
        ).bind(
            id,
            userId,
            level,
            institution,
            startDate || null,
            endDate || null,
            description || null
        ).run();

        return response({
            message: "Formación registrada correctamente",
            id
        }, 201, corsHeaders);
    }

    const academicId = academicMatch ? academicMatch[1] : null;

    // EDITAR FORMACION
    if (academicId && request.method === "PUT") {
        const data = await request.json();

        const level = String(data.level || "").trim();
        const institution = String(data.institution || "").trim();
        const startDate = String(data.start_date || "").trim();
        const endDate = String(data.end_date || "").trim();
        const description = String(data.description || "").trim();

        if (!level || !institution) {
            return response({
                error: "El nivel educativo y la institución son obligatorios"
            }, 400, corsHeaders);
        }

        const existing = await env.DB.prepare(
            "SELECT id FROM academic_records WHERE id = ? AND user_id = ?"
        ).bind(academicId, userId).first();

        if (!existing) {
            return response({
                error: "No se encontró el registro"
            }, 404, corsHeaders);
        }

        await env.DB.prepare(
            `UPDATE academic_records
             SET level = ?, institution = ?, start_date = ?,
                 end_date = ?, description = ?
             WHERE id = ? AND user_id = ?`
        ).bind(
            level,
            institution,
            startDate || null,
            endDate || null,
            description || null,
            academicId,
            userId
        ).run();

        return response({
            message: "Formación actualizada correctamente"
        }, 200, corsHeaders);
    }

    // ELIMINAR FORMACION
    if (academicId && request.method === "DELETE") {
        const result = await env.DB.prepare(
            "DELETE FROM academic_records WHERE id = ? AND user_id = ?"
        ).bind(academicId, userId).run();

        if (result.meta.changes === 0) {
            return response({
                error: "No se encontró el registro"
            }, 404, corsHeaders);
        }

        return response({
            message: "Formación eliminada correctamente"
        }, 200, corsHeaders);
    }
}



// FORMACION EXTRACURRICULAR, EXPERIENCIA, PROYECTOS, HABILIDADES E INTERESES

const moduleConfigs = {
    extracurricular: {
        table: "extracurricular",
        fields: ["type", "title", "institution", "date", "description"],
        required: ["title"],
        order: "date"
    },
    experience: {
        table: "work_experience",
        fields: ["company", "position", "start_date", "end_date", "description"],
        required: ["company", "position"],
        order: "start_date"
    },
    projects: {
        table: "projects",
        fields: ["title", "subject", "date", "description"],
        required: ["title"],
        order: "date"
    },
    skills: {
        table: "skills",
        fields: ["name", "description", "category"],
        required: ["name"],
        order: "name"
    },
    interests: {
        table: "interests",
        fields: ["name", "category"],
        required: ["name"],
        order: "name"
    }
};

const moduleMatch = path.match(/^\/api\/(extracurricular|experience|projects|skills|interests)(?:\/([^/]+))?$/);

if (
    moduleMatch &&
    ["GET", "POST", "PUT", "DELETE"].includes(request.method)
) {
    const moduleName = moduleMatch[1];
    const recordId = moduleMatch[2];
    const config = moduleConfigs[moduleName];

    // VALIDAR SESION
    const token = getToken(request);

    if (!token) {
        return response({
            error: "No has iniciado sesión"
        }, 401, corsHeaders);
    }

    const tokenHash = await sha256(token);

    const session = await env.DB.prepare(
        "SELECT user_id, expires_at FROM sessions WHERE token_hash = ?"
    ).bind(tokenHash).first();

    if (!session || session.expires_at <= Math.floor(Date.now() / 1000)) {
        if (session) {
            await env.DB.prepare(
                "DELETE FROM sessions WHERE token_hash = ?"
            ).bind(tokenHash).run();
        }

        return response({
            error: "La sesión no es válida o ha expirado"
        }, 401, corsHeaders);
    }

    const userId = session.user_id;
    const table = config.table;
    const fields = config.fields;

    // CONSULTAR REGISTROS
    if (request.method === "GET" && !recordId) {
        const records = await env.DB.prepare(
            `SELECT id, ${fields.join(", ")}
             FROM ${table}
             WHERE user_id = ?
             ORDER BY ${config.order} DESC`
        ).bind(userId).all();

        return response({
            records: records.results
        }, 200, corsHeaders);
    }

    // REGISTRAR REGISTRO
    if (request.method === "POST" && !recordId) {
        const data = await request.json();

        for (const field of config.required) {
            if (!String(data[field] || "").trim()) {
                return response({
                    error: "Completa los campos obligatorios"
                }, 400, corsHeaders);
            }
        }

        const id = crypto.randomUUID();

        const values = fields.map(field => {
            const value = String(data[field] || "").trim();
            return value || null;
        });

        await env.DB.prepare(
            `INSERT INTO ${table}
             (id, user_id, ${fields.join(", ")})
             VALUES (?, ?, ${fields.map(() => "?").join(", ")})`
        ).bind(id, userId, ...values).run();

        return response({
            message: "Registro guardado correctamente",
            id
        }, 201, corsHeaders);
    }

    // EDITAR REGISTRO
    if (request.method === "PUT" && recordId) {
        const data = await request.json();

        for (const field of config.required) {
            if (!String(data[field] || "").trim()) {
                return response({
                    error: "Completa los campos obligatorios"
                }, 400, corsHeaders);
            }
        }

        const values = fields.map(field => {
            const value = String(data[field] || "").trim();
            return value || null;
        });

        const result = await env.DB.prepare(
            `UPDATE ${table}
             SET ${fields.map(field => `${field} = ?`).join(", ")}
             WHERE id = ? AND user_id = ?`
        ).bind(...values, recordId, userId).run();

        if (result.meta.changes === 0) {
            return response({
                error: "No se encontró el registro"
            }, 404, corsHeaders);
        }

        return response({
            message: "Registro actualizado correctamente"
        }, 200, corsHeaders);
    }

    // ELIMINAR REGISTRO
    if (request.method === "DELETE" && recordId) {
        const result = await env.DB.prepare(
            `DELETE FROM ${table}
             WHERE id = ? AND user_id = ?`
        ).bind(recordId, userId).run();

        if (result.meta.changes === 0) {
            return response({
                error: "No se encontró el registro"
            }, 404, corsHeaders);
        }

        return response({
            message: "Registro eliminado correctamente"
        }, 200, corsHeaders);
    }
}



// CERRAR SESION
if (path === "/api/logout" && request.method === "POST") {
    const token = getToken(request);

    if (!token) {
        return response({
            error: "No hay una sesión activa"
        }, 401, corsHeaders);
    }

    const tokenHash = await sha256(token);

    await env.DB.prepare(
        "DELETE FROM sessions WHERE token_hash = ?"
    ).bind(tokenHash).run();

    return response({
        message: "Sesión cerrada correctamente"
    }, 200, corsHeaders);
}

            return response({
                error: "Ruta no encontrada"
            }, 404, corsHeaders);

        } catch (error) {
            return response({
                error: "Ocurrió un error interno en el servidor"
            }, 500, corsHeaders);
        }
    }
};
