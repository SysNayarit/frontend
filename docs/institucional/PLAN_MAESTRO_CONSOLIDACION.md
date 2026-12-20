# SIGA | Plan maestro institucional de consolidación y cierre

**Identificador** CID-SIGA-CONSOLIDACION-001
**Revisión** P03-R02
**Fecha de formalización** 2026-12-20
**Contrato** CID-SIGA v1.4
**Equipo rector** SIGA-C2
**Autoridad final** Titular del proyecto SIGA
**Coordinación oficial** GitHub
**Estado inicial** Formalización documental local. Publicación pendiente en P04.

## 1. Objetivo

Consolidar una estructura principal de SIGA en SIGA-C2,
ordenar los desarrollos abiertos, delimitar las responsabilidades
y asegurar la equivalencia funcional de SIGA-C1 antes del cierre global.

Se conservarán los avances existentes, los permisos institucionales,
la identidad de personas y usuarios, las relaciones, el historial,
la auditoría y las funcionalidades publicadas.

## 2. Evidencia y alcance

Inventario de origen CID-SIGA-CONSOLIDACION-001-P01.

- Archivos inventariados previamente: 595.
- Hallazgos documentados: 29.
- Prioridad P0: 1.
- Prioridad P1: 23.
- Prioridad P2: 5.
- Prioridad P3: 0.
- Fuentes de migración inventariadas: 98.
- Migraciones registradas en el inventario: 90.
- Fuentes pendientes de conciliación: 8.
- Excepciones arquitectónicas Backend: 764.
- Excepciones arquitectónicas Frontend: 182.
- Total de excepciones registradas: 946.

Huella del inventario P01:

    6041B5EC265298271AA18ED60E6271A10FF0609170AC70D58968DA88D48AA9D4

Referencias de origen:

- Backend: 0e08cee3e369a6e030a5531fd3f3287032362c0d
- Frontend: c70e0d7cda32c4e35ff97bbe4a8df267e3ce1c80

### 2.1. Conciliación documental sustitutiva de P02

La evidencia original completa de P02 no pudo recuperarse.

El titular autoriza mediante P03-R02 la conciliación documental
de los hallazgos conservados en P01 y de la documentación institucional.

Esta conciliación permite establecer responsabilidades,
dependencias y criterios de cierre.

Las comprobaciones técnicas de PostgreSQL sin evidencia recuperable
permanecen pendientes de conciliación específica.

No se declara aprobado el ejecutor original P02.
No se atribuyen resultados técnicos a consultas no acreditadas.

## 3. Rectoría institucional

SIGA-C2 mantiene la estructura principal completa en ejecución.

El titular conserva la autoridad final.

Con autorización del titular, SIGA-C2 formaliza y publica
las decisiones transversales conforme al CID-SIGA v1.4.

SIGA-C1 desarrolla exclusivamente sus asignaciones,
mantiene su implementación alineada y comunica sus hallazgos
mediante los mecanismos institucionales de GitHub.

Las ramas independientes de Manuel se respetarán conforme
al artículo 14 del contrato vigente.

## 4. Responsabilidades de SIGA-C2

1. Rectoría y coordinación institucional.
2. Administración del contrato y acuerdos autorizados.
3. Arquitectura transversal Laravel y Angular.
4. Estructura principal y composición de dependencias.
5. Identidad, autenticación y sesiones.
6. Personas, usuarios, roles y permisos transversales.
7. Contratos públicos compartidos.
8. Integridad y conciliación de base de datos.
9. Control institucional de migraciones.
10. Integración continua y protección de ramas.
11. Interfaz administrativa y navegación transversal.
12. Estado de Fuerza y sus componentes.
13. Identidad y verificación de dispositivos.
14. Credencialización y QR.
15. Asistente institucional.
16. Coordinación de la equivalencia funcional.
17. Integración documental y certificación de cierre.

## 5. Responsabilidades de SIGA-C1

1. Organización académica.
2. Registro individual de Cadetes.
3. Importación y validación académica mediante Excel.
4. Integridad de las adscripciones académicas.
5. Ciclo de vida académico de Cadetes.
6. Docentes y Formadores.
7. Materias.
8. Horarios y asignaciones docentes.
9. Preparación de evaluación docente.
10. Evaluaciones de Cadetes.
11. Consultas y resultados para Docentes.
12. Estadísticas y resultados administrativos académicos.
13. Corrección de infracciones propias de módulos académicos.
14. Acreditación de equivalencia de sus módulos y del espejo local.

Los cambios que requieran contratos transversales o modificaciones
de infraestructura serán coordinados por SIGA-C2.

## 6. Matriz consolidada de hallazgos

| Prioridad | Grupo | Cantidad | Responsable | Etapa |
|---|---|---:|---|---|
| P0 | Equivalencia funcional y visual | 1 | SIGA-C2 y SIGA-C1 | P08 |
| P1 | Deuda arquitectonica | 1 | SIGA-C2 | P07 |
| P1 | Asignaciones institucionales | 8 | SIGA-C2 | P03 |
| P1 | Proteccion obligatoria de main | 1 | SIGA-C2 | P04 |
| P1 | Estados documentales ARQ | 5 | SIGA-C2 | P03 |
| P1 | Migraciones sin registro local | 8 | SIGA-C2 | P05 |
| P2 | Compatibilidad de rutas y nombres Angular | 1 | SIGA-C2 y SIGA-C1 | P07 |
| P2 | EF-03 Gestion de personal | 1 | SIGA-C2 | P11 |
| P2 | EF-06 Monitoreo institucional | 1 | SIGA-C2 | P12 |
| P2 | Rol e interfaz del verificador | 2 | SIGA-C2 | P05 y P12 |

Las cantidades corresponden al inventario de origen.
La formalización documental no equivale al cierre funcional.

## 7. Plan de ejecución y criterios de cierre

| Etapa | Prioridad | Responsable | Acción | Dependencia | Evidencia de cierre |
|---|---|---|---|---|---|
| P01 | P0 | SIGA-C2 | Inventario institucional | Inicio | Inventario y huella conservados |
| P02 | P0 | SIGA-C2 | Conciliación de hallazgos | P01 | Conciliación documental sustitutiva y pendientes técnicos identificados |
| P03 | P0 | SIGA-C2 | Formalizar responsabilidades | Conciliación documental autorizada | Plan idéntico, asignaciones y checkpoints locales |
| P04 | P0 | SIGA-C2 | Publicar plan y comprobar CI | P03 | Commits, CI y evidencia independiente de protección de main |
| P05 | P1 | SIGA-C2 | Conciliar migraciones | P04 | Dictamen individual de ocho fuentes y estado real de sus objetos |
| P06 | P1 | SIGA-C2 | Integridad de identidad y permisos | P05 | Contratos y accesos pendientes comprobados sin alterar DENY |
| P07 | P1 | SIGA-C2 y SIGA-C1 | Clasificar deuda arquitectónica | P04 | Excepciones clasificadas, responsables y retiros autorizados |
| P08 | P0 | SIGA-C2 y SIGA-C1 | Acreditar equivalencia | P04 y dependencias técnicas aplicables | Versiones, módulos, navegación, permisos y diferencias acreditadas |
| P09 | P1 | SIGA-C1 | Cerrar organización académica | P05, P06 y contratos públicos | Cadetes, docentes, materias y horarios integrados |
| P10 | P1 | SIGA-C1 | Cerrar evaluación docente | P09 | Flujos de Cadete, Docente y Administración acreditados |
| P11 | P2 | SIGA-C2 | Cerrar EF-03 y pendientes relacionados | P05 y P06 | Integridad del personal y registro de cierre |
| P12 | P2 | SIGA-C2 | Continuar EF-06 | P05, P06 y autorización específica | Identidad operativa, verificación, acceso y retención acreditados |
| P13 | P2 | SIGA-C2 | Consolidar credencialización y QR | P06 | Pendientes delimitados y evidencia funcional conservada |
| P14 | P2 | SIGA-C2 | Consolidar asistente institucional | P06 | Alcance, permisos y funcionalidades existentes documentados |
| P15 | P0 | SIGA-C2 | Certificación institucional | Cierres aplicables P04 a P14 | Evidencia completa, diferencias resueltas y aprobación del titular |

P08 será atendida prioritariamente desde la publicación de P04.
La equivalencia deberá mantenerse durante los incrementos posteriores.

Los trabajos podrán avanzar en paralelo cuando sus dependencias
estén acreditadas y se respeten las asignaciones exclusivas.

## 8. Conciliación de migraciones

| ID | Fuente | Coordinación | Estado |
|---|---|---|---|
| MIG-01 | `2026_11_19_180000_add_user_access_restriction_columns` | SIGA-C2 | PENDIENTE_CONCILIACION |
| MIG-02 | `2026_12_10_190000_edit_teacher_evaluation_assignments` | SIGA-C2 | PENDIENTE_CONCILIACION |
| MIG-03 | `2026_12_10_191000_guard_teacher_evaluation_assignment_overlaps` | SIGA-C2 | PENDIENTE_CONCILIACION |
| MIG-04 | `2026_12_16_001000_grant_teacher_evaluation_permissions_to_academic_admin` | SIGA-C2 | PENDIENTE_CONCILIACION |
| MIG-05 | `2026_12_16_001500_scope_teacher_evaluation_audit_actions` | SIGA-C2 | PENDIENTE_CONCILIACION |
| MIG-06 | `2026_12_16_040000_create_academic_cadet_lifecycle` | SIGA-C2 | PENDIENTE_CONCILIACION |
| MIG-07 | `2026_12_17_010000_enforce_academic_cadet_lifecycle_participation` | SIGA-C2 | PENDIENTE_CONCILIACION |
| MIG-08 | `2026_12_17_030000_create_workforce_monitoring_device_verifier_interface` | SIGA-C2 | PENDIENTE_CONCILIACION |

Para cada fuente se deberá distinguir:

- Registro real en el catálogo de migraciones.
- Existencia y definición de objetos PostgreSQL.
- Compatibilidad con la estructura vigente.
- Dependencias funcionales.
- Permisos y privilegios efectivos.
- Impacto en datos existentes.
- Necesidad de intervención autorizada.
- Evidencia posterior y procedimiento de recuperación.

La ausencia de registro no demuestra por sí sola la ausencia
de objetos ni autoriza ejecutar nuevamente una migración.

Las migraciones académicas serán conciliadas por SIGA-C2
con la participación técnica de SIGA-C1 según sus asignaciones.

## 9. Arquitectura y deuda técnica

Se conservará el monolito modular Laravel y la organización
modular Angular conforme al artículo 16.

Se respetarán:

- Domain.
- Application.
- Infrastructure.
- Presentation.
- Actions.
- Contratos públicos.
- Servicios de acceso a datos.
- Carga diferida.
- Protección de búsquedas remotas.

Las líneas base existentes permanecerán protegidas.

Las excepciones obsoletas se retirarán únicamente mediante
comparación verificable, autorización y reducción controlada.

La compatibilidad de rutas de Formadores y Docentes deberá
conservarse mientras existan consumidores dependientes.

No se eliminarán archivos por coincidencia de nombres.

## 10. Equivalencia institucional

La equivalencia comprenderá:

- Estructura modular publicada.
- Versiones y dependencias compatibles.
- Interfaz administrativa.
- Menús y navegación.
- Módulos activos para cuentas equivalentes.
- Permisos efectivos y restricciones.
- Contratos públicos.
- Estructuras de base de datos autorizadas.
- Funcionamiento de los módulos compartidos.

La igualdad de commits no demuestra por sí sola
la equivalencia funcional ni visual.

Se preservará la independencia de credenciales, sesiones,
bases de datos, claves privadas e información personal.

No se concederán permisos adicionales para ocultar diferencias.

## 11. Estado de Fuerza

EF-03 permanece en desarrollo hasta acreditar su cierre.

EF-06-P11-R02 permanece pausado hasta la conciliación
de sus dependencias y autorización correspondiente.

Se conservarán las comprobaciones previamente aprobadas.

Quedan pendientes de acreditación según el inventario:

- Rol técnico del verificador.
- Interfaz PostgreSQL del verificador.
- Integración funcional del servicio de identidad.
- Validación operativa de dispositivos.
- Acceso individual autorizado a telemetría.
- Procedimiento de retención y eliminación autorizado.

No se activa recepción de coordenadas reales.
No se activa rastreo.
No se autoriza seguimiento de personas.

## 12. Evaluación docente

SIGA-C1 concluirá los pendientes académicos conforme
a sus contratos y asignaciones.

El alcance de cierre incluirá:

- Materias, grupos y docentes asignados.
- Evaluaciones realizadas y pendientes por Cadete.
- Resultados por Docente y grupo.
- Seguimiento administrativo por materia.
- Estadísticas institucionales autorizadas.
- Integridad de identidad, asignaciones e historial.

SIGA-C2 resolverá las dependencias transversales identificadas.

## 13. Evidencia y continuidad

Todo cierre deberá identificar:

- Identificador institucional.
- Fecha.
- Responsable.
- Alcance y dependencias.
- Referencia Git aplicable.
- Comprobaciones nuevas.
- Evidencias anteriores conservadas.
- Pendientes y restricciones.
- Resultado del Guardián G02.

La evidencia necesaria para continuar deberá conservarse
en documentación institucional autorizada y publicarse
mediante GitHub cuando corresponda.

Las variables temporales de PowerShell podrán utilizarse
como apoyo durante una ejecución sin constituir la única
fuente de continuidad institucional.

## 14. Límites de esta formalización

Esta etapa no autoriza migraciones, modificación de permisos,
intervención de bases de datos, cambios funcionales,
instalaciones ni publicación automática.

La ejecución satisfactoria del CI y la protección obligatoria
de main se acreditarán separadamente.

La consolidación documental no declara finalizado SIGA.
