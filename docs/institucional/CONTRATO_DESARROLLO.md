# CID-SIGA v1.4
## Contrato Institucional de Desarrollo SIGA

**Aprobación:** 2026-12-08
**Actualización v1.2:** 2026-12-10
**Actualización v1.3:** 2026-12-17
**Aplicación:** SIGA-C1, SIGA-C2 y asistentes de IA.
**Checkpoint inicial:** CID-SIGA-20261208-001
**Checkpoint histórico de v1.3:** CID-SIGA-ARQ-20261217-001
**Actualización v1.4:** 2026-12-19
**Checkpoint vigente:** CID-SIGA-COORDINACION-001
**Vigencia v1.4:** al publicarse en main de ambos repositorios.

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

### Artículo 16. Arquitectura modular y control automatizado

**16.1. Arquitectura objetivo**

SIGA adopta un monolito modular Laravel para Backend y una organización
Angular por funcionalidades para Frontend, mediante Feature Modules,
componentes standalone y carga diferida.

La adecuación de funcionalidades existentes será incremental.
No se autoriza una reconstrucción general de los sistemas.

**16.2. Separación de responsabilidades**

Cada módulo respetará las siguientes capas o responsabilidades:

- Domain: entidades, reglas de negocio, objetos de valor y contratos
  propios del dominio, independientes de frameworks y persistencia.
- Application: casos de uso, Actions, coordinación y contratos públicos.
- Infrastructure: persistencia, adaptadores, Eloquent, servicios
  externos e implementación de contratos.
- Presentation: controladores, solicitudes, respuestas y componentes
  de interacción con los usuarios.

Domain no dependerá de Application, Infrastructure ni Presentation.
Application dependerá del dominio y de contratos explícitos.
Infrastructure implementará los contratos correspondientes.
Presentation utilizará los casos de uso públicos de Application.

La composición de dependencias se realizará en puntos de configuración
explícitos. No se autoriza el acceso directo a componentes internos
de otros módulos ni la creación de dependencias circulares.

Los componentes compartidos tendrán responsabilidades transversales
documentadas y no serán un mecanismo para evadir el aislamiento.

**16.3. Organización Angular**

Cada funcionalidad tendrá límites explícitos y organización por
responsabilidades equivalentes a Domain, Application,
Infrastructure y Presentation, según corresponda.

Los Feature Modules se expresarán mediante áreas funcionales,
rutas propias y componentes standalone; no se exige introducir
NgModules únicamente por razones de organización.

Los componentes de presentación no accederán directamente a HTTP.
El consumo de API será responsabilidad de servicios y adaptadores
Angular de la funcionalidad correspondiente.

Las funcionalidades tendrán carga diferida, salvo excepciones
técnicas explícitas y autorizadas, y no importarán directamente
implementaciones internas de otras funcionalidades.

**16.4. Reglas obligatorias y verificables**

| Código | Regla | Verificación automatizada |
|---|---|---|
| ARQ-01 | Aislamiento de módulos | Detectar dependencias prohibidas entre módulos y dependencias circulares. |
| ARQ-02 | Comunicación mediante contratos públicos | Verificar dependencias entre capas y módulos, así como el uso exclusivo de contratos públicos autorizados. |
| ARQ-03 | Domain puro | Rechazar referencias a Laravel, Eloquent, facades y peticiones HTTP dentro de Domain. |
| ARQ-04 | Patrón Actions | Separar casos de uso de los controladores y verificar su comportamiento mediante pruebas automatizadas. |
| ARQ-05 | Servicios Angular | Impedir llamadas directas a HTTP desde componentes. |
| ARQ-06 | Carga diferida | Verificar la configuración de rutas de cada módulo y detectar cargas anticipadas no autorizadas. |
| ARQ-07 | Búsquedas remotas | Comprobar que las respuestas obsoletas no sustituyan búsquedas recientes. |
| ARQ-08 | Integridad institucional | Preservar identidad, relaciones, permisos e historial mediante comprobaciones de contratos y pruebas focalizadas. |
| ARQ-09 | Integración continua | Ejecutar pruebas de arquitectura y bloquear publicaciones que incumplan las reglas mediante un control CI obligatorio. |

Para ARQ-07, la cancelación de solicitudes anteriores o mecanismos
equivalentes de identificación de consultas deberán garantizar
que solamente la búsqueda vigente pueda actualizar el resultado.
Las pruebas verificarán expresamente respuestas fuera de orden.

Para ARQ-08 se conservarán la identidad Persona-Usuario, las
relaciones institucionales, las asignaciones, los permisos,
las restricciones de acceso y los historiales existentes.
Los cambios de modelo requerirán autorización institucional.

Las pruebas arquitectónicas y unitarias no sustituyen las pruebas
funcionales reales exigidas por el artículo 15.
Las comprobaciones con datos institucionales conservarán sus
autorizaciones, aislamiento y protecciones vigentes.

**16.5. Herramientas de comprobación**

Las primeras implementaciones aprovecharán PHPUnit, TypeScript
y Vitest, ya declarados en los proyectos.

No se autoriza instalar herramientas adicionales, modificar
dependencias ni actualizar archivos de bloqueo sin aprobación
independiente.

Las comprobaciones de arquitectura serán reproducibles,
automatizadas y capaces de emitir un resultado de fallo
cuando se detecte una infracción aplicable.

**16.6. Adecuación incremental y deuda arquitectónica**

Las funcionalidades publicadas y las pruebas previamente aprobadas
se conservarán.

La incorporación de controles utilizará una línea base de
dependencias heredadas identificadas y documentadas.
No se introducirán nuevas infracciones ni se ampliarán las
existentes sin autorización institucional expresa.

Las excepciones deberán identificar el módulo, responsable,
justificación, alcance y condición de retiro.
No se permitirá regenerar automáticamente la línea base
para ocultar incumplimientos nuevos.

Cada intervención reducirá progresivamente la deuda existente,
sin imponer refactorizaciones masivas ni repetir pruebas
funcionales aprobadas sin causa justificada.

**16.7. Integración continua obligatoria**

La arquitectura será un criterio de aceptación y publicación.

Los repositorios oficiales deberán contar con controles
automatizados de arquitectura y comprobaciones obligatorias
antes de integrar cambios en main.

La activación técnica comprenderá workflows de CI, comprobaciones
negativas y positivas, y una configuración efectiva de GitHub
que impida integrar cambios con resultados obligatorios fallidos.

Un workflow ejecutado después de publicar no constituye por sí
solo un bloqueo efectivo de integración.

La activación será coordinada y autorizada expresamente,
sin fusiones automáticas ni modificación unilateral de las
reglas de publicación.

Hasta confirmar dichos controles, se realizará revisión
arquitectónica focalizada previa a cada publicación.
No se declarará activo un bloqueo CI no comprobado.

**16.8. Coordinación institucional**

SIGA-C2 coordinará los contratos arquitectónicos, las reglas
transversales y la implementación inicial de los controles CI.

SIGA-C1 y SIGA-C2 mantendrán sus tareas exclusivas y serán
responsables del cumplimiento arquitectónico de sus módulos.

La sincronización continuará exclusivamente mediante GitHub.
Se mantienen las autorizaciones, el Guardián y los artículos 1 a 15.

Las condiciones de colaboración del artículo 14 se respetarán.
No se modificarán las ramas independientes de Manuel.
Sus integraciones a main deberán satisfacer las comprobaciones
institucionales aplicables.

**16.9. Vigencia y trazabilidad**

El CID-SIGA v1.4 adquirirá vigencia documental al publicarse
en main de ambos repositorios oficiales.

La implementación y activación de los controles automáticos
serán incrementos independientes de la formalización documental.

Ningún módulo será declarado arquitectónicamente adecuado,
funcionalmente validado u operativo sin evidencia suficiente.

### Artículo 17. Rectoría exclusiva y equivalencia funcional

**17.1. Autoridad institucional**

SIGA-C2 es el equipo rector del proyecto SIGA y mantiene
la estructura principal completa en ejecución.

Previa autorización del titular del proyecto, SIGA-C2 es el
único equipo autorizado para formalizar, modificar y publicar:

- El Contrato Institucional de Desarrollo SIGA.
- Los acuerdos y directrices institucionales.
- La metodología y forma de trabajo.
- La arquitectura principal y transversal.
- Las reglas de desarrollo y organización modular.
- Las asignaciones y responsabilidades institucionales.
- Los procedimientos de sincronización y publicación.
- Las reglas de arquitectura e integración continua.

El titular del proyecto conserva la autoridad final.

SIGA-C1 conserva sus responsabilidades de desarrollo,
puede presentar propuestas de modificación y registrar sus
avances y checkpoints técnicos.

SIGA-C1 deberá adecuarse a la estructura principal definida por
SIGA-C2 y abstenerse de modificar unilateralmente los acuerdos,
la metodología, las reglas transversales y el contrato.

Toda instrucción o acuerdo transversal deberá formalizarse
mediante SIGA-C2 y publicarse en GitHub.

Los equipos y sus asistentes consultarán los documentos
institucionales publicados antes de intervenir.

La coordinación ordinaria no requerirá que el titular traslade
manualmente acuerdos entre conversaciones de SIGA-C1 y SIGA-C2.

**17.2. Principio de espejo institucional**

SIGA-C2 desarrolla y mantiene la estructura completa de referencia.

SIGA-C1 deberá reproducir la estructura institucional publicada
y mantener equivalencia funcional y visual con SIGA-C2.

Para una misma versión institucional publicada, ambos equipos
deberán conservar:

- La misma estructura de módulos y carpetas en cada repositorio.
- La misma arquitectura institucional.
- Los mismos contratos públicos.
- La misma interfaz oficial.
- Los mismos menús, submenús y navegación.
- Las mismas rutas y funcionalidades publicadas.
- Los mismos módulos activos para el administrador institucional.
- Las mismas capacidades efectivas para administradores equivalentes.
- Las mismas reglas institucionales de autorización.
- La misma organización visual de los módulos compartidos.

Las contribuciones aprobadas de SIGA-C1 también deberán
incorporarse a SIGA-C2 mediante GitHub.

Los incrementos locales todavía no publicados se conservarán
y se distinguirán expresamente de la versión institucional.

La existencia de diferencias temporales durante un desarrollo
no autoriza mantener versiones institucionales incompatibles.

**17.3. Verificación de equivalencia**

Cada equipo deberá documentar, cuando corresponda,
la evidencia de ejecución de la versión institucional:

- Repositorios y commits efectivos.
- Inventario de módulos publicados.
- Módulos visibles y activos para el administrador.
- Menús, submenús, rutas y navegación.
- Capacidades y permisos efectivos del administrador equivalente.
- Configuración funcional relevante.
- Estado de las migraciones institucionales aplicables.
- Diferencias detectadas y responsable de su conciliación.

La coincidencia de commits por sí sola no acredita equivalencia
funcional o visual.

La equivalencia deberá comprobarse en ejecución y documentarse
antes de declararse aprobada.

Las diferencias se registrarán mediante GitHub y serán
coordinadas por SIGA-C2.

**17.4. Protección del trabajo y de la información**

Se conservarán las asignaciones exclusivas, los avances locales,
las funcionalidades publicadas y las ramas independientes de
Manuel conforme al artículo 14.

La equivalencia no autoriza copiar contraseñas, tokens,
claves privadas, sesiones, bases de datos ni información
personal entre equipos.

No se otorgarán permisos, roles ni privilegios adicionales
para ocultar diferencias de funcionamiento.

Toda modificación de permisos, migraciones, infraestructura
o datos requerirá su autorización correspondiente.

Se mantendrá el Guardián G02 antes de intervenir, publicar
y concluir una sincronización.

Se evitará repetir pruebas previamente aprobadas para el mismo
alcance y versión, salvo que una modificación invalide su evidencia.

**17.5. Publicación y comunicación institucional**

GitHub será la fuente oficial compartida de instrucciones,
acuerdos, contratos y decisiones institucionales.

Los acuerdos deberán disponer de identificador, fecha,
responsables, alcance, dependencias, estado y evidencia.

SIGA-C2 será responsable de la integración normativa y de
mantener coherentes los documentos de ambos repositorios.

Los cambios al contrato requerirán autorización del titular,
nueva versión y checkpoint publicado en ambos repositorios.

Los registros técnicos de SIGA-C1 se limitarán a sus tareas
y no podrán modificar las disposiciones normativas vigentes.

**17.6. Vigencia**

El artículo 17 complementa los artículos 1 a 16 y precisa
la rectoría establecida en el artículo 2.

CID-SIGA v1.4 adquirirá vigencia documental al publicarse
en la rama main de ambos repositorios oficiales.

La publicación documental y la comprobación de equivalencia
funcional constituyen etapas independientes.
