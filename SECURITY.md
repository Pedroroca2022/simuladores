# Política de seguridad — Simuladores TI

Simuladores TI es un software gratuito y de código abierto para la comunidad estudiantil (web y app Android).

## Versiones con soporte
Solo la versión publicada en https://pedroroca2022.github.io/simuladores/ y el APK de `descargas/Simuladores-TI.apk`. La app se actualiza sola, así que siempre se usa la última versión.

## Cómo reportar una vulnerabilidad
- Escribe en privado desde el formulario: https://form.jotform.com/263381317158055 (Tipo: «Algo no funciona», empieza el texto con «SEGURIDAD»).
- No abras un *issue* público ni publiques detalles hasta que esté corregido.
- Incluye: qué encontraste, cómo reproducirlo y el impacto.
- Respuesta inicial en 7 días; corrección según la gravedad.

## Controles de seguridad (AppSec)
| Área | Control |
|---|---|
| Código (SAST) | Revisión manual + CodeQL en cada cambio (`.github/workflows/codeql.yml`). Sin `innerHTML`, `eval` ni código dinámico. |
| Dependencias (SCA) | Sin librerías externas en la web. Dependabot vigila las acciones de GitHub; el panel opcional (npm) dio 0 vulnerabilidades en `npm audit`. |
| Pruebas (DAST) | Pruebas automatizadas con contenido malicioso (XSS) y verificación de la CSP antes de cada publicación. |
| Configuración segura | CSP estricta (solo código propio, sin dominios de terceros que permitan ejecutar scripts), Trusted Types obligatorio (bloquea la inyección de HTML/JS en el DOM), `object-src`/`frame-src` bloqueados, `no-referrer`, Permissions-Policy, anti-clickjacking, HTTPS obligatorio. |
| Datos | Sin cuentas ni servidores propios: el progreso vive en el dispositivo. Almacenamiento según consentimiento de cookies. |
| Reportes | Datos limpiados (caracteres de control y fórmulas de Excel neutralizadas), límites por día, campo trampa anti-bots. |
| App Android | WebView sin acceso a archivos/contenido/ubicación, Safe Browsing, solo HTTPS con certificados del sistema, enlaces `intent:`/`file:` bloqueados, puente de impresión limitado a la página propia, sin copia de seguridad en la nube, `taskAffinity` vacío (anti-StrandHogg), descargas sin redirecciones, con límite de tamaño y escritura atómica. |
| Parches | Actualización automática de la web y del contenido de la app. |
| Monitoreo | Errores técnicos anónimos (máx. 3 por día por dispositivo) en el formulario del autor. |

## Responsabilidad del mantenedor
- Mantener activa la verificación en dos pasos (2FA) de la cuenta de GitHub: el contenido de la web y de la app se publica desde este repositorio.
- El almacén de claves de firma del APK se guarda fuera del repositorio (`*.keystore` en `.gitignore`).
