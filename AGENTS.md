# SIGA | Instrucciones institucionales para IA

Leer antes de trabajar:
- docs/institucional/CONTRATO_DESARROLLO.md
- docs/institucional/ASIGNACION_TRABAJOS.md
- docs/institucional/CHECKPOINTS.md

Verificar equipo, módulo asignado, rama, origin,
HEAD local, GitHub y modificaciones pendientes.

## Funcionalidad real obligatoria — CID-SIGA v1.3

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

Aplicar las reglas ARQ-01 a ARQ-09 del CID-SIGA v1.3.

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
