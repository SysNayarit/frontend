# SIGA | Registro de checkpoints institucionales

## CID-SIGA-20261208-001

**Fecha:** 2026-12-08
**Contrato:** CID-SIGA v1.0
**Equipos:** SIGA-C1 y SIGA-C2
**Estado:** aprobado; vigente al publicarse en main.

### Acuerdos
- SIGA-C2 es el equipo principal.
- SIGA-C1 desarrolla sus tareas asignadas.
- GitHub main es la fuente oficial compartida.
- Se ratifican los artículos 11, 12 y 13.
- Se exige publicación incremental verificada.
- Los asistentes trabajarán en tareas diferenciadas.
- Se conserva el Guardián solo como diagnóstico
  Git manual asistido.
- Se descartan las protecciones experimentales.

### Versiones de partida
Backend: 9e321523b52ce426baf23f09645a19c626ce3561
Frontend: 48be62564d8080393aae170ff2be61a55bfcec98

Son versiones previas a los commits documentales.

### Documentación relacionada
- CONTRATO_DESARROLLO.md
- ASIGNACION_TRABAJOS.md
- AGENTS.md

Los commits de publicación se identificarán
mediante el historial Git verificado.

## CID-SIGA-20261208-002

**Fecha:** 2026-12-08
**Contrato:** CID-SIGA v1.1
**Acuerdo:** colaboración con Manuel y respeto a sus ramas.
**Estado:** aprobado; vigente al publicarse en main.

### Decisiones

- CID-SIGA y Guardián aplican a SIGA-C1 y SIGA-C2.
- Manuel conserva las ramas que ya utiliza.
- No habrá modificación automática de sus ramas.
- No se le impondrán controles locales de C1/C2.
- Se le comunicarán lineamientos y contratos.
- Sus avances se revisarán antes de integrar a main.
- Se respetarán autoría, historial y trabajo existente.
- Cualquier integración requerirá coordinación,
  validación y autorización.

### Archivos documentales actualizados

- CONTRATO_DESARROLLO.md
- ASIGNACION_TRABAJOS.md
- CHECKPOINTS.md

### Referencias anteriores

Backend: 0e4177d4b4b02a09bbe3d37b667ade69fb4bdeab
Frontend: 068135f0fc94601163f9edc6100ce22290b6be5e

Los commits nuevos de esta actualización se
identificarán mediante el historial Git publicado.

## CID-SIGA-20261210-001

**Fecha:** 2026-12-10
**Contrato:** CID-SIGA v1.2
**Acuerdo:** Artículo 15. Funcionalidad real, completa y verificable.
**Responsable de integración:** SIGA-C2.
**Aplicación:** SIGA-C1, SIGA-C2 y asistentes de IA.
**Estado:** aprobado; vigente al publicarse en main de ambos repositorios.

### Decisiones

- Prohibir simulaciones como sustituto de funcionalidades reales.
- Exigir integración completa de los componentes solicitados.
- Exigir modelos IA, reconocimiento y síntesis de voz reales.
- Validar mediante servicios y dependencias institucionales reales.
- Automatizar las comprobaciones técnicamente posibles.
- No confundir compilación o publicación con operación integral.
- Conservar los artículos 1 a 14.
- Mantener las publicaciones pequeñas y frecuentes.
- Respetar las condiciones de colaboración del artículo 14.
- Completar las funcionalidades pendientes de módulos anteriores.

### Criterio de aceptación

Funcionamiento real demostrado para cada funcionalidad
solicitada, con evidencia verificable y sin sustituir
servicios operativos mediante simulaciones.

### Aplicación inmediata al asistente institucional

El conector de IA y la interfaz ya publicados constituyen
avances de implementación. No acreditan todavía un
asistente integralmente operativo.

Permanecen pendientes la instalación y validación del
modelo real, las consultas institucionales integradas,
el reconocimiento y la síntesis de voz y las comprobaciones
de aceptación funcional correspondientes.

### Versiones de partida

Backend: bc67098559e989d7a7b0b43c6076649b52c8b265
Frontend: 07132d25ed07b21e3f183c0e68c2a7c78b7378e9

### Documentos actualizados

- AGENTS.md
- CONTRATO_DESARROLLO.md
- ASIGNACION_TRABAJOS.md
- CHECKPOINTS.md

Los commits de publicación se identificarán en el
historial oficial de GitHub.

## CID-SIGA-ARQ-20261217-001

- Fecha: 2026-12-17.
- Equipo integrador: SIGA-C2.
- Aplicación: SIGA-C1 y SIGA-C2.
- Etapa: ARQ-01, formalización documental.
- Contrato anterior: CID-SIGA v1.2.
- Contrato objetivo: CID-SIGA v1.3.
- Artículo incorporado: 16.
- Arquitectura objetivo: monolito modular Laravel y organización Angular por funcionalidades.
- Separación Domain, Application, Infrastructure y Presentation.
- Patrón Actions y comunicación mediante contratos públicos.
- Componentes standalone, servicios Angular y carga diferida.
- Reglas obligatorias: ARQ-01 a ARQ-09.
- Búsquedas remotas protegidas contra respuestas obsoletas.
- Integridad institucional, identidad, permisos e historial conservados.
- Herramientas iniciales: PHPUnit, TypeScript y Vitest existentes.
- Adecuación incremental sin reconstrucción general.
- Línea base de arquitectura y pruebas automatizadas: pendientes.
- Workflows CI y bloqueo efectivo de integración: pendientes.
- Asignaciones exclusivas C1 y C2: conservadas.
- Acuerdos anteriores y artículo 15: conservados.
- Pruebas funcionales aprobadas: no repetidas.
- Base Backend: 3e125fcb1c51ef5f5ec1e453c2813c23a1a4c99e.
- Base Frontend: cedca617d074495168983c77273f79f3b82c7c1d.
- Sin migraciones, instalaciones ni modificaciones de código funcional.
- Publicación documental: pendiente de autorización.
- Vigencia: al publicarse en main de ambos repositorios.
- Siguiente: ARQ-02, controles arquitectónicos Backend.

## CID-SIGA-ARQ-FRONTEND-20261217-001

- Fecha: 2026-12-17.
- Equipo: SIGA-C2.
- Etapa: ARQ-03.
- Contrato objetivo: CID-SIGA v1.3.
- Dependencia: CID-SIGA-ARQ-BACKEND-20261217-001.
- Backend base: 3e125fcb1c51ef5f5ec1e453c2813c23a1a4c99e.
- Frontend base: cedca617d074495168983c77273f79f3b82c7c1d.
- Responsable: IA-ARQ-C2.
- Controles nuevos mediante TypeScript AST y Vitest existentes.
- Reglas cubiertas: ARQ-01, ARQ-02, ARQ-03, ARQ-05, ARQ-06 y control complementario ARQ-07.
- Aislamiento modular, contratos publicos, capas y ciclos.
- Componentes standalone y carga diferida.
- Deteccion estatica de dependencias HTTP en presentacion.
- Utilidad reutilizable de ultima busqueda vigente.
- Pruebas arquitectonicas nuevas aprobadas: 10.
- Pruebas unitarias nuevas de busqueda aprobadas: 5.
- Total Vitest focalizado: 15 pruebas aprobadas.
- TypeScript focalizado: aprobado.
- Correccion ARQ-03-R01: captura estable de body para el recorrido AST en funciones anidadas.
- Linea base original de 186 excepciones conservada mediante SHA256 identico.
- Evidencia ARQ-03-R02: TypeScript aprobado y catorce pruebas Vitest aprobadas.
- Evidencia ARQ-03-R03: filtro demasiado restrictivo; ninguna prueba ejecutada.
- Evidencia ARQ-03-R04: exclusivamente la prueba de linea base pendiente aprobada.
- Timeout de la prueba de inventario completo ampliado a 120 segundos.
- Las catorce pruebas aprobadas no fueron ejecutadas nuevamente.
- Inspector, utilidad de busquedas y linea base original conservados.
- Ocho pruebas PHPUnit anteriores conservadas sin repeticion.
- Linea base inicial SHA256: 63C04A2DCA5C97E434825481159774B380663AF2DFCA794AC930E3BC126CB531.
- Excepciones iniciales: 186.
- Regeneracion automatica de linea base: prohibida.
- Las busquedas existentes no fueron modificadas ni declaradas funcionalmente certificadas.
- Adecuacion del legado: incremental y autorizada.
- CI obligatorio: pendiente ARQ-04.
- Base de datos y componentes existentes: sin modificaciones.
- Dependencias nuevas: ninguna.
- Estado: aprobado tecnicamente; pendiente publicacion.



## CID-SIGA-ARQ-CI-20261218-001

- Equipo responsable: SIGA-C2.
- Contrato objetivo: CID-SIGA v1.3, Articulo 16.
- Etapa: ARQ-04, preparacion local de integracion continua.
- Dependencias: ARQ-01, ARQ-02 y ARQ-03 aprobadas.
- Evidencia anterior conservada: 8 PHPUnit y 15 Vitest.
- No se repitieron pruebas arquitectonicas locales.
- Workflow Backend: `.github/workflows/architecture.yml`.
- Workflow Frontend: `.github/workflows/architecture.yml`.
- Control Backend: `SIGA Architecture Backend`.
- Control Frontend: `SIGA Architecture Frontend`.
- Eventos futuros: push y pull_request sobre main.
- Permisos del runner: lectura del repositorio.
- Acciones externas fijadas mediante SHA.
- Dependencias restauradas exclusivamente desde lockfiles.
- Sin instalaciones adicionales en SIGA-C2.
- Linea base Backend: 764 excepciones autorizadas.
- Linea base Frontend: 186 excepciones autorizadas.
- Prohibido ampliar automaticamente las excepciones.
- Reduccion de deuda sujeta a revision institucional.
- Sin ejecucion de migraciones ni acceso a la BD institucional.
- Sin cambios funcionales, permisos o usuarios.
- Avances locales de EF-06 preservados.
- Sin commit, push, pull ni publicacion automatica.
- Estado: CI_PREPARADO_LOCALMENTE.
- Validacion real de GitHub Actions: pendiente.
- Proteccion obligatoria de main: pendiente de autorizacion.
- La publicacion inicial debe conciliar los avances EF-06
  incluidos en el inventario arquitectonico Backend.
- Requerir controles de estado estrictos y revision de cambios
  en workflows, inspectores, pruebas y lineas base.
- No permitir omision administrativa de controles obligatorios.
- Siguiente etapa: ARQ-04-R01_PUBLICACION_Y_ACTIVACION_CI.

## CID-SIGA-ARQ-CI-PUBLICACION-20261218-001

- Fecha: 2026-12-18.
- Equipo integrador: SIGA-C2; responsable: IA-ARQ-C2.
- Contrato vigente: CID-SIGA v1.3, articulos 15 y 16.
- Antecedente: CID-SIGA-ARQ-CI-20261218-001.
- Etapas de referencia: ARQ-04-R03, ARQ-04-R04 y ARQ-04-R05.
- Alcance: registrar el estado real de la publicacion de ARQ y EF-06, sin cambios funcionales.
- Backend publicado en main: `cdcd461b50f1fef864a1cd4a1ff9968febfd288d` (13 archivos).
- Frontend publicado en main: `57c4defe616380be4be71c205e6fb860f1144163` (12 archivos).
- CID-SIGA v1.3: publicado en ambos repositorios oficiales.
- G02 de ARQ-04-R05: aprobado, arboles locales limpios y alineacion con GitHub del 100 % en esa comprobacion.
- Ejecucion GitHub Actions Backend: [50438719185](https://github.com/Gardurom/Backend/actions/runs/50438719185), control `SIGA Architecture Backend`, conclusion success.
- Ejecucion GitHub Actions Frontend: [50439724036](https://github.com/SysNayarit/frontend/actions/runs/50439724036), control `SIGA Architecture Frontend`, conclusion success.
- Pasos de proteccion de linea base y PHPUnit Backend; proteccion de linea base, TypeScript y Vitest Frontend: aprobados en sus respectivas ejecuciones.
- Evidencia local anterior: 8 pruebas PHPUnit y 15 Vitest conservadas; sin repeticion local ni relanzamiento manual de workflows.
- Lineas base autorizadas conservadas: 764 excepciones Backend y 186 Frontend. No se autoriza su regeneracion automatica.
- Consulta remota previa a este registro: ambas ramas main sin proteccion activa y sin rulesets registrados.
- CI ejecutado y aprobado: SI. Bloqueo obligatorio de integracion mediante GitHub: PENDIENTE.
- ARQ-04: publicacion y ejecucion CI aprobadas; cierre definitivo pendiente de activar y verificar los controles obligatorios sobre main.
- Hasta la activacion efectiva, aplicar la revision arquitectonica focalizada previa a cada publicacion exigida por el articulo 16.7, sin repetir pruebas aprobadas que no resulten afectadas.
- EF-06: incremento de codigo fuente de identidad y verificacion de dispositivos publicado; instalacion de la interfaz migratoria del verificador, activacion operativa y validaciones pendientes no acreditadas por esta publicacion.
- Sin nuevas migraciones, cambios de base de datos, instalaciones locales, modificaciones de permisos ni activacion de rastreo durante este registro.
- Publicacion autorizada exclusivamente de este checkpoint, conservando los anteriores y las asignaciones C1/C2.
- Este registro es documental: no cambia el contrato ni activa reglas de GitHub; los workflows normales pueden ejecutarse para los nuevos commits documentales.
- Sincronizacion posterior: un incremento documental por repositorio; conciliar con fast-forward autorizado antes de iniciar la siguiente tarea, conforme al articulo 11.
- Siguiente: cierre de la proteccion obligatoria de CI cuando exista acceso administrativo suficiente; continuacion de EF-06 bajo los acuerdos vigentes y previa alineacion.


## CID-SIGA-ARQ-CONTRATOS-ANGULAR-001

- Fecha: 2026-12-19.
- Equipo responsable: SIGA-C2.
- Etapa: ARQ-05-P03.
- Contrato: CID-SIGA v1.3.
- Dependencia: ARQ-05-P02 aprobada tecnicamente.
- Contratos Angular: Identidad, Autenticacion, Personas y Usuarios.
- Composicion: proveedores institucionales registrados en src/main.ts.
- Servicios de autenticacion existentes: reutilizados.
- Transporte: puerto tipado y adaptador de infraestructura.
- API REST existente: conservada, sin endpoints nuevos.
- Nuevos archivos TypeScript: 6.
- Validacion TypeScript del incremento: aprobada.
- Diferencias arquitectonicas respecto a la linea base: 0.
- Excepciones nuevas: 0.
- Lineas base e inspectores: intactos.
- Pruebas Backend y Vitest previamente aprobadas: no repetidas.
- Modulos academicos SIGA-C1: intactos.
- Doce archivos locales ARQ-05-P02 Backend: conservados.
- Avances EF-06: conservados.
- Migraciones, instalaciones y escrituras institucionales: ninguna.
- Administracion de cuentas y flujos visuales compartidos: pendientes de integracion.
- Validacion autenticada real: pendiente.
- Publicacion: pendiente de autorizacion.
- Siguiente etapa: ARQ-05-P04.

## CID-SIGA-COORDINACION-001

- Fecha del acuerdo: 2026-12-19.
- Contrato anterior: CID-SIGA v1.3.
- Contrato aprobado: CID-SIGA v1.4.
- Artículo incorporado: 17.
- Autoridad final: titular del proyecto.
- Responsable de integración normativa: SIGA-C2.
- Responsable de adecuación: SIGA-C1.
- Alcance: todos los módulos y procedimientos institucionales.
- Dependencias: CID-SIGA v1.3, G02 y asignaciones vigentes.
- Backend de partida: 95b3e59fd9bb2dd7775a5b2747871ec3888308e8.
- Frontend de partida: 3caae8e85da201c16192733cdb608163b72d9637.
- Autorización de formalización y publicación: recibida.
- Vigencia: publicación conjunta en main de ambos repositorios.
- Commits de publicación: identificables por este acuerdo en Git.
- Validación documental: coherencia de los contratos y del registro.
- Equivalencia visual y funcional: pendiente de evidencia conjunta.
- Pruebas funcionales anteriores: conservadas.
- Migraciones y modificaciones de permisos: fuera de alcance.

### Rectoría exclusiva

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

### Equivalencia institucional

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

### Continuidad

- Conservar los avances exclusivos de ambos equipos.
- Identificar las diferencias reales de la interfaz administrativa.
- Corregir las diferencias bajo coordinación de SIGA-C2.
- Adecuar SIGA-C1 mediante sincronización institucional autorizada.
- Registrar posteriormente la evidencia de equivalencia funcional.


## SIGA-C2-ESPEJO-PUB05-INTEGRACION-001

- 2026-12-19 | SIGA-C2 | CID-SIGA v1.4 | Entrega tecnica SIGA-C1-PUB-05.
- Bases de integracion 484b0ea21ada90e5e01cf91a0ec8497f008273e4 y 31c91f7a21838a16857d1c383194aa894bbae9a3.
- Docentes y Materias. Se conserva el piloto historico fuera del CI.
- PUB-03 adaptado con puertos publicos para edicion de persona y acceso.
- Composicion diferida en app.routes.ts. Sin ampliar permisos.
- Retiro exclusivo de las cuatro excepciones obsoletas de PUB-03 (186 a 182).
- Candidato Angular comprobado en entorno aislado. SHA256 del conjunto 3612819f66fde17ec1e0e2b2a68af19e1038e0846e11f50e496e457986eb57e4.
- Integracion local. Pendientes validacion autenticada, equivalencia visual y publicacion.


## CID-SIGA-ESPEJO-001-P03-UI-001

Fecha UTC: 2026-12-19T20:39:06.196Z

- Contexto administrativo de Materias corregido.
- Subrutas de Materias contempladas.
- Textos de navegacion recuperados.
- Etiqueta de accesibilidad y simbolo de Inicio corregidos.
- Enlaces y permisos originales conservados.
- Comprobaciones nuevas P03: 8.

## CID-SIGA-ESPEJO-001-P04-LOGICA-001

Fecha UTC: 2026-12-19T20:39:06.196Z

- Compilador Angular existente utilizado en memoria.
- Seis plantillas institucionales analizadas.
- Condiciones de navegacion y permisos verificadas.
- Comprobaciones nuevas P04: 70.
- Escenarios de permisos controlados en memoria.
- Sin navegadores ni acceso a PostgreSQL.
- Identidad real y equivalencia visual pendientes.

## CID-SIGA-ESPEJO-001-P05-CONSOLIDACION-001

Fecha UTC: 2026-12-19T20:39:06.196Z

Equipo rector: SIGA-C2.

Contrato vigente: CID-SIGA v1.4.

- Integracion local PUB-05 conservada.
- Contratos publicos de Docentes y Materias conservados.
- Excepciones Angular conservadas: 182.
- Cambios anteriores protegidos: 21 archivos.
- Incorporacion de dos correcciones funcionales Angular.
- Sin ampliacion de permisos ni nuevas dependencias.
- Sin migraciones, modificaciones de BD o cambios de roles.
- Sin intervencion en el equipo SIGA-C1.

### Referencias de preparacion

- Backend base: 484b0ea21ada90e5e01cf91a0ec8497f008273e4
- Frontend base: 31c91f7a21838a16857d1c383194aa894bbae9a3
- Integracion Angular previa SHA256: 3612819f66fde17ec1e0e2b2a68af19e1038e0846e11f50e496e457986eb57e4
- Layout corregido Git blob: 1474492cb1db0e3c578dad37d79fb9a0234d1fe4
- Menu corregido Git blob: eabd25eb3b71d23eb3af0626db302aee08364544

### Pendientes

- Verificacion autenticada del administrador real.
- Equivalencia visual entre equipos.
- Autorizacion y publicacion controlada.
- Confirmacion del CI de los nuevos commits.
- Alineacion posterior de SIGA-C1 mediante GitHub.

Estado: preparacion local. Sin publicacion.


## CID-SIGA-CONSOLIDACION-001-P03-RESPONSABILIDADES-001

- Fecha: 2026-12-20
- Equipo rector: SIGA-C2.
- Contrato: CID-SIGA v1.4.
- Etapa: CID-SIGA-CONSOLIDACION-001-P03-R02.
- Alcance: responsabilidades y plan maestro institucional.
- Dependencia: inventario P01 conservado.
- Evidencia original P02: no recuperada.
- Conciliación documental sustitutiva: autorizada por el titular.
- Hallazgos de origen: 29.
- Migraciones pendientes de conciliación: 8.
- Excepciones arquitectónicas de origen: 946.
- Responsabilidades SIGA-C2: 17.
- Responsabilidades SIGA-C1: 14.
- Plan maestro: PLAN_MAESTRO_CONSOLIDACION.md.
- SHA256 plan maestro: 613D6852D2876F5AFCDA43B4809E7290545D79F883AB8B060ADF5A212D6F59A8
- Referencia Backend: 0e08cee3e369a6e030a5531fd3f3287032362c0d
- Referencia Frontend: c70e0d7cda32c4e35ff97bbe4a8df267e3ce1c80
- Pruebas anteriores repetidas: 0.
- Consultas PostgreSQL ejecutadas: 0.
- Código funcional modificado: no.
- Contrato modificado: no.
- Permisos, usuarios y roles modificados: no.
- Migraciones ejecutadas: no.
- Publicación: pendiente de P04.
- Protección obligatoria de main: pendiente de acreditación.
- Equivalencia funcional y visual: pendiente.
- EF-06-P11-R02: pausado.
- Cierre global: pendiente.

Las comprobaciones técnicas cuya evidencia original no se encuentra
disponible deberán conciliarse individualmente, sin declarar resultados
no demostrados ni repetir comprobaciones que conserven evidencia válida.

## CID-SIGA-CONSOLIDACION-001-P07-R02-A02

### Consolidaci?n del primer incremento de reducci?n arquitect?nica

- Fecha de registro 2026-12-21 15:38:01 America/Mexico_City.
- Contrato CID-SIGA v1.4.
- Equipo rector y responsable SIGA-C2.
- Repositorio SysNayarit/frontend.
- Rama main.
- M?dulo Usuarios.
- Lote L01, identidad y contratos transversales.
- Subgrupo F01, navegaci?n de Usuarios.
- Incremento t?cnico CID-SIGA-CONSOLIDACION-001-P07-R02-A01.
- Estado local con aprobaci?n t?cnica.
- Publicaci?n y CI del incremento pendientes.

### 1. Referencias de continuidad

- Backend d4a18d41e9a5dc46b1bbabf609bf6bb59f97c36c.
- Frontend cf160a78667cc2497e327208ef8aee9883dad4a1.
- CI Backend anterior 50893015580.
- P07 conserva el diagn?stico arquitect?nico aprobado.
- P07-R01 conserva la distribuci?n hist?rica de la deuda.
- P07-R02 conserva la delimitaci?n de identidad y contratos.
- P07-R02-A01 acredita la correcci?n y los dos retiros.
- Autorizaci?n expresa del titular registrada en el chat.
- Se conservan las 117 comprobaciones anteriores.

### 2. Intervenci?n t?cnica autorizada

SIGA-C2 sustituy? el acceso privado a AuthContextService
en el componente de navegaci?n de Usuarios mediante el
contrato p?blico AUTHENTICATION_CONTRACT.

El adaptador institucional conserva la delegaci?n del m?todo
hasPermission al contexto de autenticaci?n existente.

Archivo intervenido

- src/app/usuarios/presentation/molecules/users-module-navigation/users-module-navigation.component.ts

Contrato p?blico reutilizado

- src/app/auth/application/public-api/access-contracts.ts

Proveedor institucional conservado

- src/app/auth/infrastructure/public-access.providers.ts

La intervenci?n comprende exclusivamente la importaci?n
y la inyecci?n de la dependencia p?blica.

### 3. Retiro controlado de excepciones

Se autorizaron y acreditaron exclusivamente dos retiros
de la regla ARQ-02 correspondientes al componente indicado.

| Identificador | Dependencia retirada | Ocurrencias | Estado |
|---|---|---:|---|
| DEU-0184 | CAPA_PROHIBIDA y CONTRATO_PRIVADO, conjunto F01 | 1 | Retirada |
| DEU-0185 | CAPA_PROHIBIDA y CONTRATO_PRIVADO, conjunto F01 | 1 | Retirada |

Claves arquitect?nicas retiradas del conjunto F01

- CAPA_PROHIBIDA:src/app/auth/auth-context.service.ts
- CONTRATO_PRIVADO:src/app/auth/auth-context.service.ts

La correspondencia individual de identificadores se conserva
en el plan hist?rico P07-R01.

- L?nea base intervenida architecture/frontend-baseline.json.
- Excepciones retiradas 2.
- Excepciones nuevas 0.
- Excepciones ajenas modificadas 0.
- Diferencias pendientes del candidato A01 0.
- Metadatos originales conservados.
- Inventario hist?rico source_files conservado.
- Regeneraci?n autom?tica deshabilitada.
- Inspectores institucionales conservados.

### 4. Conciliaci?n de deuda arquitect?nica

| ?mbito | Antes | Despu?s | Reducci?n |
|---|---:|---:|---:|
| Excepciones Backend | 764 | 764 | 0 |
| Excepciones Frontend | 182 | 180 | 2 |
| Excepciones globales | 946 | 944 | 2 |
| Ocurrencias Backend | 1632 | 1632 | 0 |
| Ocurrencias Frontend | 182 | 180 | 2 |
| Ocurrencias globales | 1814 | 1812 | 2 |
| Excepciones L01 | 216 | 214 | 2 |
| Ocurrencias L01 | 375 | 373 | 2 |
| Excepciones F01 | 2 | 0 | 2 |

La reducci?n corresponde al estado local de SIGA-C2.
Las referencias hist?ricas de R01 y R02 permanecen intactas.
Los dem?s lotes conservan su clasificaci?n original.

### 5. Navegaci?n y autorizaci?n conservadas

Rutas conservadas

- /usuarios/perfiles-permisos
- /usuarios
- /usuarios/registro
- /usuarios/roles/masivo

Permisos conservados

- perfiles.ver
- roles.ver
- usuarios.asignar_roles
- usuarios.crear
- usuarios.ver

La asignaci?n masiva conserva la exigencia conjunta
de usuarios.asignar_roles y roles.ver.

Se conservan los m?todos del componente, la plantilla,
las rutas, los proveedores y el contexto institucional.
No se concedieron permisos ni se crearon sesiones paralelas.

### 6. Evidencia t?cnica conservada de A01

- TypeScript 6.0.2 con validaci?n focalizada aprobada.
- Tipo inyectado AuthenticationContract.
- Resultado booleano de hasPermission confirmado.
- An?lisis de plantilla Angular aprobado.
- Equivalencia est?tica aprobada.
- Comparaci?n del candidato mediante inspector original aprobada.
- Dos excepciones obsoletas acreditadas.
- Integridad de los 47 archivos protegidos confirmada.
- Otras 132 fuentes Angular conservadas.
- Control git diff --check aprobado.
- Guardi?n G02 inicial y final de A01 aprobados.
- ?ndices Git conservados.

### 7. Huellas SHA-256 de continuidad

#### Diagn?stico P07

- FEA91CE593D1F7F3A2C26855892C90D11D171A406E09331CE454FB5C59F93A70

#### Plan hist?rico P07-R01

- D369847AAF728CCEA70D1AED8C70241D1F4DB941DDDA1E0258B4C4CF70893D67

#### Expediente P07-R02

- 756CD2F8B8C3A0967A3F7877C121A7EA39F3F9FCACD73A7A3EDA24F56B12580A

#### Delimitaci?n P07-R02

- C2FCC346191BC8FDA3B312E482EB77DED5A992F4A2610BB2F35BB4345CE02460

#### Evidencia t?cnica P07-R02-A01

- 6C617DFFFB0C705EEE14ABA2043591DCFB3238748673920E799A485666DB6C26

#### Componente anterior

- EF8C48F6A1D440067369C4EBE6E235404282F1A5A7BDB29B0F2DBCAA8539F108

#### Componente corregido

- 7D2E6BB75B5BE6EAB184623C59E366F31A33F6A9981F6FD2D3A470AEFF6CF617

#### L?nea base Frontend anterior

- 32EBB9601BF47C9B7A848F9AC3C84E0A3FD64CC804D0705BD35D7D826B69EBF2

#### L?nea base Frontend reducida

- 26E4E048F3E5AAD5AE38B960B26BE7891C1129E71CB9F8012930744FF5960A00

#### L?nea base Backend conservada

- 72EE154E00DC50DBA79EEE25405B392AE7E0409992E4CB253BE2259C2075DDA4

### 8. Control documental A02

La consolidaci?n se limita al presente checkpoint.
El Guardi?n G02 inicial y el control previo de integridad
acreditan las referencias y los cuatro avances locales.

Las comprobaciones documentales comprenden la coincidencia
de huellas, la trazabilidad del retiro y la conciliaci?n
aritm?tica de los totales registrados en A01.

Las pruebas aprobadas se conservan mediante sus evidencias.
El dictamen final de escritura e integridad se emite en consola.

### 9. Responsabilidades y restricciones

- SIGA-C2 mantiene la rector?a de los contratos transversales.
- SIGA-C2 conserva la responsabilidad de publicaci?n.
- SIGA-C1 conserva sus avances y responsabilidades acad?micas.
- La sincronizaci?n institucional se realizar? mediante GitHub.
- Las intervenciones acad?micas compartidas requieren coordinaci?n.
- Se conserva la precedencia DENY.
- Se conserva la elegibilidad institucional.
- Se conserva la decisi?n de mantener la cuenta Cadete sin rol.
- Se conserva academico.evaluacion_docente.editar sin concesi?n.
- Las siete migraciones confirmadas permanecen intactas.
- MIG-08 y EF-06-P11-R02 permanecen reservadas para P12.
- La protecci?n de main contin?a diferida por el titular.

### 10. Pendientes de continuidad

- Publicaci?n autorizada de los avances locales.
- Confirmaci?n del CI correspondiente al nuevo incremento.
- Validaci?n funcional integral de la navegaci?n.
- Acreditaci?n posterior de equivalencia entre equipos.
- Reducci?n incremental de las 214 excepciones restantes de L01.
- Continuidad de los lotes restantes conforme al plan maestro.

La aprobaci?n de F01 corresponde al alcance t?cnico acreditado.
El cierre integral de P07 y del proyecto SIGA permanece pendiente.

<!-- FIN CID-SIGA-CONSOLIDACION-001-P07-R02-A02 -->
