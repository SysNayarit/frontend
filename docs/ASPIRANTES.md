# SIGA — Aspirantes: Frontend y operación académica

**Corte de evidencia:** 9 de diciembre de 2026.

**Estado:** actualización documental propuesta tras C85-05C.4B-R1; describe la base publicada de `feature/c82-integracion-conjunta` y la protección extraordinaria implementada y probada localmente el 9 de diciembre. Pendiente de aprobación documental, consolidación y publicación de los nuevos cambios. No acredita publicación en `main`, despliegue ni liberación a producción.

**Ubicación:** `docs/ASPIRANTES.md` del repositorio Frontend.

## 1. Alcance y ubicación

Aspirantes se presenta dentro de Organización Académica, en el contexto de Administración Académica. Se conserva la navegación acordada, sin duplicar opciones en el menú principal. El encabezado es «SIGA · Aspirantes» y el título «Recepción y gestión de aspirantes». La pantalla conserva avisos de tratamiento autorizado de información; en ambientes de pruebas se emplean únicamente datos ficticios. El módulo no identifica automáticamente el ambiente de despliegue: esa característica general queda pendiente de coordinación.

La aceptación integral de aspirantes no equivale a incorporación como cadete ni crea cuentas de Usuario. El Backend es autoridad de identidad, estados, autorización, integridad, registro, aceptación y auditoría. Este documento complementa `docs/ASPIRANTES.md` del Backend y las decisiones compartidas `DECISIONES_TECNICAS.md`, `ACADEMICO.md`, `PERSONA.md`, `ARQUITECTURA_TECNICA.md` y `AUTENTICACION_SEGURIDAD.md`.

## 2. Estructura

Angular 22, TypeScript, Tailwind CSS y Vitest, conforme a la plataforma. No se introdujo otro framework de presentación ni una dependencia adicional en esta adecuación.

| Archivo o componente | Responsabilidad |
|---|---|
| `src/app/academico/presentation/pages/academic-organization-page.component.ts` | Integración de Aspirantes en Organización Académica según permiso efectivo. |
| `src/app/aspirantes/aspirantes-xlsx-local-page.component.ts` | Selección de proceso y XLSX, revisión local, solicitud explícita de inspección al servidor, resultados y acceso a recepción. |
| `aspirantes-xlsx-local-reader.ts` | Prevalidación de estructura XLSX en navegador. No concede validez institucional. |
| `aspirantes-excel-api.service.ts` | Contrato HTTP y validación de respuesta de inspección; consulta de procesos. Conserva tipos y ruta históricos. |
| `aspirantes-recepcion-lotes.component.ts` | Estado de recepción, cargas individuales, conciliación, registro, aceptación, descarte, rechazo, archivo e historial. Valida respuestas y capacidades. |
| `aspirantes-aceptados.component.ts` | Búsqueda, ficha, participaciones, contactos, consulta y descarga de documentos según capacidades. |
| `aspirantes-local-preview-page.component.ts`, `aspirantes-preview-page.component.ts` | Demostraciones históricas; conservar sus avisos de simulación y restricciones existentes. No son el flujo operativo institucional. |

Los nombres de archivos y tipos históricos (`ProcesoPrueba`, `procesos-prueba`, `local`) no implican que la operación actual se limite a un proceso ficticio. Se preservan para evitar cambios innecesarios de contrato. La ruta directa `/aspirantes` conserva su guarda existente `aspirantesInspectionGuard`; la ruta `/academico/organizacion` conserva `academicOrganizationViewGuard`. La integración local se activa por permiso `aspirantes.inspeccionar_excel`; la recepción exige también `aspirantes.consultar_recepcion` y `aspirantes.recibir_entregas`. No atribuir a la ruta directa los mismos requisitos del espacio académico sin verificar sus guardas específicas.

## 3. Flujo operativo

1. Iniciar sesión mediante el mecanismo institucional. No usar cuentas de laboratorio en producción.
2. Acceder a Organización Académica; localizar Aspirantes. Consultar procesos disponibles. Seleccionar un proceso autorizado para las operaciones de recepción. La opción de inspección de identidades permite una revisión preliminar sin proceso seleccionado.
3. Seleccionar XLSX y validar en navegador. Enviar al servidor únicamente mediante la acción explícita correspondiente. La inspección no registra aspirantes. Una hoja, campos de texto, diez encabezados, máximo 5 MiB y 1000 filas útiles; la revisión local además limita filas físicas. No confundir la validación local con una revisión de identidad ni con la autenticidad de documentos.
4. Preparar recepción. Si existe una entrega incompleta, emplear la recuperación de contingencia cuando proceda; no crear otra por error. Si no existe entrega, seleccionar proceso para iniciar.
5. Iniciar recepción con XLSX de la entrega. Seleccionar los PDF correspondientes; aunque se seleccionen varios, se transfieren individualmente. Nombre `FOLIO.pdf` con Folio en mayúsculas y extensión minúscula, máximo 10 MiB por documento sujeto a límite HTTP efectivo.
6. Comprobar correspondencia y cerrar recepción cuando coincidan los documentos esperados y recibidos. Revisar identidades, folios y reenvíos. Resolver observaciones con los procedimientos institucionales autorizados. No repetir un registro ya aceptado.
7. Registrar entrega para revisión institucional. Confirmar aceptación integral únicamente cuando el resultado sea favorable y se disponga del permiso; el servidor revalida la entrega antes de aceptarla. Si se rechaza una entrega registrada, concluir la limpieza autorizada y conservar su auditoría.
8. Tras comprobar la aceptación, pulsar «Recibir nueva entrega». Se archiva la recepción, no los documentos definitivos. El historial de entregas aceptadas del propio usuario muestra hasta veinte resultados. La consulta de aspirantes aceptados es independiente de la recepción activa y queda acotada por permisos y alcance del servidor.

El personal concluye ordinariamente una entrega antes de recibir otra; la recuperación de una entrega incompleta es excepcional. No se ofrece el fin de turno como paso normal para abandonar una operación.

## 4. Estados y continuidad institucional

El componente valida el contrato JSON de `GET /api/aspirantes/recepcion-lotes` y operaciones relacionadas. No debe inferir aceptación del texto `PENDIENTE_CONCILIACION`: el indicador `es_aceptacion` y el resumen confirmado permiten distinguir una entrega aceptada cuyo estado local aún no se archiva. `registrada` protege contra el descarte directo. `puede_aceptar` informa capacidad; no sustituye comprobaciones del servidor. `proceso_operable` informa que el proceso de la entrega sigue autorizado y activo.

| Caso | Acciones en interfaz |
|---|---|
| No hay entrega ni proceso seleccionado | Consultar/preparar recepción; se pide seleccionar proceso para iniciar. |
| Proceso seleccionado y entrega operable | Flujo ordinario sujeto a estado, permisos y validaciones. |
| Proceso de la entrega ya no autorizado | Aviso de indisponibilidad; no ofrecer operaciones ordinarias que amplíen la recepción. |
| Entrega temporal no registrada fuera de alcance | Se conserva la opción legítima de descarte. |
| Entrega registrada pendiente de aceptación | Se conserva protegida; no ofrecer descarte. Resolver alcance institucional antes de reanudar. |
| Rechazo previamente iniciado | Permitir conclusión de limpieza sin volver a seleccionar ese proceso. |
| Entrega aceptada | Permitir archivo/conclusión preservando documentos definitivos. |
| HTTP 409 `RECUPERACION_PENDIENTE` | Ocultar estado y controles de nueva entrega, desactivar recuperación ordinaria y mostrar solicitud de intervención autorizada. |

La sección de recepción permanece disponible para sus usuarios autorizados incluso sin proceso seleccionado. La consulta de aceptados conserva su presentación habitual al seleccionar proceso. El retiro de autorización durante una recepción se probó mediante respuestas simuladas, no mediante retirada efectiva en el entorno real; sigue pendiente ese ensayo integral.

### Contingencia extraordinaria: estado de recepción ausente

El Backend distingue una ausencia legítima de entrega de una inconsistencia detectada en la custodia propia del usuario. En el segundo caso devuelve HTTP 409 `RECUPERACION_PENDIENTE`. El componente `aspirantes-recepcion-lotes.component.ts` limpia el estado de recepción representado, desactiva la recuperación ordinaria y muestra: «Existe una inconsistencia en la recepción documental. No inicies otra entrega. Solicita una recuperación autorizada al responsable del SIGA.» La misma protección se aplica cuando la reconsulta posterior a otro error devuelve ese código. No se agrega una pantalla de recuperación automática ni se ofrece una acción que reconstruya o elimine expedientes. El operador debe conservar la información y notificar al responsable; después de la restitución autorizada, consultar nuevamente. El mensaje no implica que se haya certificado la integridad de todos los documentos ni que cualquier pérdida de almacenamiento pueda repararse. La recuperación normal de una entrega incompleta con estado existente sigue disponible.

## 5. Contratos y seguridad

Usar URLs relativas del Backend, sesión Sanctum stateful y CSRF; no crear JWT, guardar tokens de sesión ni inventar permisos/endpoints. `GET /api/user` permite consultar la sesión existente. `GET /sanctum/csrf-cookie` inicializa CSRF, no autentica. La autorización efectiva permanece en el Backend, con DENY prevalente. Los perfiles y contextos guían la experiencia de usuario. La ocultación de botones no sustituye una protección de API.

Los siete permisos específicos son `aspirantes.inspeccionar_excel`, `aspirantes.consultar_recepcion`, `aspirantes.recibir_entregas`, `aspirantes.aceptar_entregas`, `aspirantes.consultar_aspirantes`, `aspirantes.consultar_documentos` y `aspirantes.descargar_documentos`. No conceder un permiso implícito por seleccionar un proceso ni por pertenecer a un perfil.

Se consumen los endpoints `/api/aspirantes/inspecciones/excel`, `/procesos-prueba`, `/procesos/{proceso}/inspecciones/excel`, `/recepcion-lotes` (estado/revisión, inicio, PDF, cierre, persistencia, aceptación, descarte, rechazo, archivo e historial) y `/aceptados` (capacidades, búsqueda, ficha y acceso documental). Consultar el documento del Backend para métodos, parámetros y permisos exactos. Las respuestas se validan antes de representarlas, y los errores se presentan sin divulgar información privada. Si una operación no se completa, consultar el estado de la entrega antes de reintentar; no asumir que una respuesta perdida significa que no hubo registro.

Las advertencias de seguridad, conciliación preliminar, no incorporación como cadete y limitación de la revisión PDF se mantienen. No descargar, copiar o compartir expedientes fuera de los procedimientos institucionales. En laboratorio, utilizar exclusivamente material sintético.

## 6. Evidencia de validación y estado de compilación

- C85-02C y D: integración en Organización Académica; rol académico exclusivo, consulta y aceptación sintéticas, conclusión, verificación visual negativa sin rol; pruebas de autorización HTTP realizadas en Backend.
- C85-02E.1C.2: ocho pruebas nuevas de continuidad, junto con las cinco del servicio Excel y seis de integración académica: 19/19. C85-02E.1C.4: cuatro comprobaciones visuales y diez HTTP reportadas tras los controles nuevos.
- C85-02E.2C-R1: 19/19 pruebas tras adecuación de leyendas y referencias textuales. El ejecutor rechazó indebidamente el texto de salida y restituyó archivos; E.2C-R2 recuperó los mismos seis candidatos en custodia dual y compiló producción correctamente, sin repetir pruebas ya acreditadas.
- C85-02E.2D: seis de seis comprobaciones visuales reportadas; encabezado sin identificador C81-03B.3A, título institucional, aviso de pruebas preservado, etiqueta de proceso adecuada, recepción y consulta preservadas, entrega anterior disponible.
- Build de producción E.2C-R2: 35 archivos compilados. Tamaño inicial 557.28 kB frente al umbral de advertencia de 500 kB; advertencias CommonJS de `qrcode` (Eventos en este build) y `jsqr` (Credenciales). No son errores de compilación. No se modificaron presupuestos ni dependencias compartidas.

Archivos de pruebas: `aspirantes-excel-api.service.spec.ts`, `aspirantes-continuidad-institucional.spec.ts` y `aspirantes-organizacion-academica.spec.ts`. La cobertura indicada no constituye una regresión completa de todo el Frontend ni una auditoría global de accesibilidad, seguridad o rendimiento. Conservar pruebas de acceso y continuidad aunque cambien las leyendas; cuando sea posible, preferir criterios estructurados de ejecución sobre expresiones regulares aplicadas a salidas decoradas.

- C85-05C.3-R1: 21/21 pruebas Angular en tres archivos de pruebas, incluidas dos nuevas sobre la contingencia directa y la reconsulta posterior a error. El primer intento falló por una espera asíncrona insuficiente y una limpieza incompleta del entorno de pruebas; se corrigió exclusivamente la prueba, no el código funcional. Compilación satisfactoria con 557.28 kB iniciales (umbral 500 kB) y avisos CommonJS de `qrcode` y `jsqr` en Credenciales; no se modificaron dependencias ni presupuestos compartidos.
- C85-05C.4A: recepción y verificación local de 1000 aspirantes y 1000 PDF sintéticos, 7/7; no es una medición del navegador, de la red o de aceptación integral en PostgreSQL.
- C85-05C.4B-R1: 6/6 HTTP y conservación con sesión real del Administrador del laboratorio; GET y nuevo inicio bloqueados con 409, restitución y disponibilidad posterior. El comportamiento visual nuevo se comprobó mediante pruebas de componente; no se inició Angular en el ensayo HTTP.

Pendientes conjuntos: instalación limpia y actualización coordinada de Backend, escenario real de retirada de proceso durante recepción, rechazo interrumpido con PostgreSQL real, validación de carga representativa y de aceptación integral a volumen, revisión de requisitos de producción y aprobación de despliegue. La advertencia genérica de ambientes de pruebas no es una detección automática del ambiente. No modificar controles compartidos ni publicar desde la rama local sin aprobación.

Referencia local antes de consolidación: HEAD Frontend `c8d520568cde446b55819bca78fb2989ac769dd5`, base de integración publicada; main de referencia `b483f192b0fcb9ab6ea22ab141415a21942c9850`. Un componente y una prueba modificados localmente, sin commit. Evidencias custodiadas por el responsable, PCP 0069 y 0077, C85-02E y C85-05C.3-R1/.4A/.4B-R1. Actualizar referencias de publicación solo cuando se verifiquen los commits remotos correspondientes.
