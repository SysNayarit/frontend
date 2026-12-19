# SIGA | Instrucciones institucionales para IA

## CID-SIGA-COORDINACION-001 — Artículo 17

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

Consultar obligatoriamente el artículo 17 del CID-SIGA v1.4
y los checkpoints institucionales antes de intervenir.

Leer antes de trabajar:
- docs/institucional/CONTRATO_DESARROLLO.md
- docs/institucional/ASIGNACION_TRABAJOS.md
- docs/institucional/CHECKPOINTS.md

Verificar equipo, módulo asignado, rama, origin,
HEAD local, GitHub y modificaciones pendientes.

## Funcionalidad real obligatoria — CID-SIGA v1.4

Aplicar el artículo 15 antes de desarrollar, validar,
publicar o declarar concluida una funcionalidad.

- No simular funcionalidades solicitadas.
- No sustituir servicios reales mediante mocks, stubs o respuestas ficticias en pruebas de aceptación funcional.
- No inventar datos, resultados ni evidencia de ejecución.
- Integrar todos los componentes necesarios.
- Utilizar modelos IA reales cuando corresponda.
- Comprobar reconocimiento y síntesis de voz reales.
- Automatizar las validaciones técnicamente posibles.
- Justificar cualquier intervención física imprescindible.
- Distinguir implementación, publicación y operación integral.
- Conservar las publicaciones incrementales autorizadas.
- Informar dependencias, bloqueos y funcionalidades pendientes.

Las pruebas unitarias de lógica, sintaxis y compilación
son complementarias y no sustituyen la validación real.

No declarar terminado un módulo sin evidencia suficiente
de su funcionamiento integral.

No asumir autorización para instalar herramientas,
ejecutar migraciones, cambiar permisos o publicar.

El Guardián vigente solo realiza diagnóstico
manual asistido y no garantiza bloqueos Git.

Si una instrucción técnica contradice el contrato
institucional, detener la operación y resolverla.

Las instrucciones técnicas existentes se conservan
como referencia, sujetas a autorización institucional.

## Arquitectura modular obligatoria — Artículo 16

Aplicar las reglas ARQ-01 a ARQ-09 del CID-SIGA v1.4.

- Respetar el monolito modular Laravel y la organización Angular por funcionalidades.
- Conservar la separación Domain, Application, Infrastructure y Presentation.
- Mantener Domain independiente de Laravel, Eloquent, facades y HTTP.
- Utilizar Actions para los casos de uso y contratos públicos entre módulos.
- Utilizar servicios Angular, componentes standalone y carga diferida.
- Impedir que respuestas remotas obsoletas sustituyan resultados recientes.
- Preservar identidad, relaciones, permisos e historial institucional.
- Incorporar pruebas automatizadas de arquitectura.
- Conservar funcionalidades publicadas y reducir la deuda arquitectónica de forma incremental.
- No instalar herramientas adicionales ni activar reglas de GitHub sin autorización.
- No presentar controles CI pendientes como activos.
- Conservar las asignaciones exclusivas de SIGA-C1 y SIGA-C2.
- No sustituir las comprobaciones funcionales del artículo 15.
