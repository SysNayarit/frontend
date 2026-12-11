# CID-SIGA v1.2
## Contrato Institucional de Desarrollo SIGA

**Aprobación:** 2026-12-08
**Actualización v1.2:** 2026-12-10
**Aplicación:** SIGA-C1, SIGA-C2 y asistentes de IA.
**Checkpoint inicial:** CID-SIGA-20261208-001
**Checkpoint vigente:** CID-SIGA-20261210-001

### Artículo 1. Fuente oficial
Los repositorios oficiales son Gardurom/Backend y
SysNayarit/frontend, rama main. GitHub es la fuente
compartida del código y los acuerdos publicados.

### Artículo 2. Organización
SIGA-C2 es el equipo principal de desarrollo y
coordinación técnica. SIGA-C1 mantiene sus módulos
y responsabilidades específicas.

### Artículo 3. Identidad y privilegios
Se utilizarán los roles oficiales: siga_owner,
siga_app, siga_migrator, siga_reader y siga_geoserver.
No se crearán nombres alternativos sin autorización.
Los privilegios del sistema operativo no equivalen
a permisos institucionales de aplicación o base.

### Artículo 4. Protección del trabajo
Verificar equipo, origin, rama, HEAD, cambios locales
y versiones remotas antes de intervenir.
No descartar trabajo ajeno ni ejecutar operaciones
destructivas como reset --hard, clean o push --force.

### Artículo 5. Publicación incremental
Publicar incrementos pequeños, coherentes y
verificados, sin esperar a terminar módulos completos.
No presentar código incompleto como funcional.
Commit y push se sujetan a autorización.

### Artículo 6. Checkpoints
Cada acuerdo relevante registrará identificador,
fecha, responsables, módulos, decisiones,
dependencias, estado, validación y commits.
Los checkpoints aprobados deberán publicarse.

### Artículo 7. Asistentes de IA
Todo asistente consultará este contrato,
las instrucciones AGENTS.md y las asignaciones
vigentes antes de modificar código.
No inventará contratos ni modificará tareas ajenas.

### Artículo 8. Sincronización
C1 y C2 se sincronizarán exclusivamente mediante
GitHub. No habrá integraciones automáticas.
Se protegerá el trabajo local antes de actualizar.

### Artículo 9. Recuperación histórica
Inventariar trabajo perdido mediante diagnóstico
de solo lectura: historial, reflog, respaldos y
evidencias. Recuperar solo cambios compatibles
con los contratos vigentes y previa validación.

### Artículo 10. Cierre de tareas
Verificar funcionalidad focalizada, proteger
resultados, registrar checkpoint y determinar
el estado de publicación antes de cerrar.

### Artículo 11. Alineación de versiones
Ninguna versión deberá acumular más de un commit
de atraso respecto a GitHub main.
Para iniciar una tarea nueva se exigen cero commits
de atraso, salvo excepción aprobada.
Un commit obliga a conciliar antes de otra tarea.
Dos o más suspenden nuevas tareas.
Se distinguirán atraso, commits locales exclusivos
y divergencia.
El Guardián vigente es diagnóstico manual asistido;
no impone bloqueos automáticos.
No se asumirá alineación si falla la consulta remota.

### Artículo 12. Actualizaciones y publicación
Las actualizaciones se aplicarán mediante
procedimientos manuales asistidos y autorizados.
Consultar GitHub antes de trabajar, publicar y
cerrar una publicación.
Publicar avances pequeños tras verificar su
funcionalidad y registrar su checkpoint.
No sobrescribir cambios ni ejecutar migraciones
automáticamente.

### Artículo 13. Exclusividad de tareas
Cada tarea activa tendrá un único responsable de
integración, equipo, identificador, módulo y alcance.
Los asistentes trabajarán en tareas diferentes.
Los cambios sobre rutas, permisos, roles, esquemas
o contratos comunes requieren coordinación previa.
Toda transferencia requiere checkpoint.
El registro documental no constituye un bloqueo
automático de concurrencia.

### Reglas transversales
Usar la base institucional siga. No crear bases
paralelas de prueba.
No instalar software ni ejecutar migraciones sin
autorización.
Las operaciones se entregarán como bloques
PowerShell completos cuando corresponda.

### Modificación del contrato
Cualquier cambio requiere acuerdo institucional,
nueva versión y checkpoint publicado.

### Artículo 14. Colaboración con Manuel

Este contrato y el Guardián institucional se aplican
directamente a SIGA-C1 y SIGA-C2.

Manuel conserva sus ramas de desarrollo existentes,
su historial, sus avances y su autonomía de trabajo.

No se eliminarán, renombrarán, fusionarán ni
modificarán sus ramas sin autorización expresa.

No se le impondrá automáticamente el Guardián,
la regla local de un commit ni el procedimiento
de actualización de SIGA-C1/C2.

Se le comunicarán las versiones del contrato,
las asignaciones, los contratos técnicos aplicables
y las indicaciones necesarias para una integración.

Antes de incorporar sus modificaciones a main:
- Identificar la rama y los commits de origen.
- Respetar el trabajo y la autoría existentes.
- Revisar tareas y módulos afectados.
- Verificar compatibilidad con nombres oficiales,
  roles, permisos, funciones y contratos.
- Revisar conflictos con tareas activas de C1/C2.
- Ejecutar validaciones focalizadas.
- Registrar un checkpoint de integración.
- Solicitar autorización para la integración.

Ninguna diferencia de versiones justificará
descartar automáticamente trabajo de Manuel.

La integración será revisada y controlada.
No se exige que Manuel abandone sus ramas.

El Guardián de C1/C2 no modifica ni bloquea
las ramas de Manuel.

### Artículo 15. Funcionalidad real, completa y verificable

**15.1. Obligatoriedad**

Todo módulo, servicio, componente, integración o funcionalidad solicitada para SIGA deberá implementarse de manera real, completa, operativa y verificable, conforme a los requisitos institucionales autorizados.

**15.2. Prohibición de simulaciones funcionales**

No se admitirán simulaciones, interfaces ficticias, respuestas prefabricadas, servicios sustitutos, funcionalidades aparentes ni datos inventados como reemplazo de los componentes reales solicitados.

Las funcionalidades deberán ejecutar efectivamente las operaciones para las cuales fueron desarrolladas.

**15.3. Integración completa**

Cada funcionalidad deberá contar con todos los componentes necesarios para su operación, incluyendo, cuando corresponda:

- Interfaz de usuario.
- Backend y servicios institucionales.
- Base de datos y persistencia.
- Autenticación y autorización.
- Validaciones y reglas de negocio.
- Integraciones y dependencias operativas.
- Manejo de errores.
- Seguridad y protección de información.

**15.4. Inteligencia artificial y voz**

Cuando una funcionalidad requiera inteligencia artificial, deberá utilizar un modelo real y operativo.

El reconocimiento de voz deberá convertir efectivamente audio en texto. La síntesis de voz deberá generar y reproducir audio inteligible.

No se considerará implementada una capacidad de inteligencia artificial o voz mediante respuestas fijas, transcripciones predeterminadas o controles visuales sin funcionamiento real.

**15.5. Validación funcional obligatoria**

La aceptación de una funcionalidad requerirá evidencia de su ejecución real, utilizando los servicios, componentes, permisos y dependencias institucionales correspondientes.

Las pruebas funcionales no deberán sustituir los servicios reales mediante simulaciones, mocks, stubs o respuestas artificiales.

Las pruebas unitarias de lógica, sintaxis y compilación podrán utilizarse como controles técnicos complementarios, pero no constituirán evidencia suficiente de funcionamiento integral.

Las pruebas sobre la base institucional deberán realizarse de manera controlada, con autorización, protección de los datos existentes y reversión cuando corresponda.

**15.6. Automatización de comprobaciones**

Los asistentes deberán proporcionar procedimientos automatizados de instalación, integración y validación.

No trasladarán al usuario actividades técnicas que puedan comprobarse mediante código, comandos, pruebas automatizadas o herramientas disponibles.

Cuando una comprobación requiera necesariamente hardware físico o intervención humana, deberá justificarse expresamente y no sustituirse mediante una simulación.

**15.7. Transparencia del avance**

Se distinguirá obligatoriamente entre los estados:

- Implementado.
- Validado técnicamente.
- Publicado.
- Validado funcionalmente.
- Operativo integralmente.
- Pendiente.
- Bloqueado.

La existencia de código, una compilación exitosa o una publicación en GitHub no demuestra por sí sola que una funcionalidad esté operativa.

**15.8. Publicaciones incrementales**

Se conservará la obligación de publicar incrementos pequeños, frecuentes y verificados, conforme a los artículos 5 y 12.

Una publicación parcial no deberá presentarse como la conclusión de un módulo completo.

**15.9. Responsabilidad de los asistentes de IA**

Los asistentes deberán identificar y completar los componentes faltantes, respetar los contratos existentes, evitar diagnósticos redundantes y comunicar expresamente cualquier limitación, dependencia o requisito pendiente.

No deberán declarar como terminado un trabajo cuyo funcionamiento real no haya sido comprobado.

**15.10. Aplicación institucional**

Este artículo será obligatorio para SIGA-C1, SIGA-C2 y los asistentes de inteligencia artificial que intervengan en su desarrollo.

Su aplicación a las integraciones de colaboradores independientes respetará las disposiciones del artículo 14.

Los módulos desarrollados anteriormente deberán ajustarse progresivamente a estos criterios, conservando el trabajo validado y completando las funcionalidades pendientes.
