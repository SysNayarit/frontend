# SIGA | Registro Institucional de Asignaciones

**Contrato:** CID-SIGA v1.3
**Checkpoint:** CID-SIGA-ARQ-20261217-001
**Estado documental:** aprobado; vigente al publicarse en main.
**Equipos:** SIGA-C1 y SIGA-C2.

## 1. Principios obligatorios

- SIGA-C2 es el equipo principal de desarrollo.
- GitHub es la fuente oficial compartida.
- Cada tarea tiene un único responsable de integración.
- Los asistentes trabajan en tareas distintas.
- Los contratos transversales requieren coordinación.
- No se sobrescribe trabajo ajeno.
- Ninguna versión debe acumular más de un commit de atraso.
- Una nueva tarea requiere alineación previa.
- Los incrementos verificados se publican frecuentemente.
- Todo acuerdo relevante requiere checkpoint institucional.
- Toda tarea aplicará los artículos 15 y 16 del CID-SIGA v1.3.
- Las reglas ARQ-01 a ARQ-09 serán de aplicación institucional.
- No se aceptarán funcionalidades simuladas.
- El cierre funcional exige evidencia de operación real.
- Una publicación parcial no equivale a módulo concluido.

## 2. Responsabilidades de SIGA-C2

Equipo: DESKTOP-DE7CCHE

Áreas de coordinación principal:

- Arquitectura institucional SIGA.
- Identidad Persona-Usuario.
- Roles, permisos y seguridad.
- Credencialización institucional.
- Generación y validación QR.
- Asistente institucional de inteligencia artificial.
- Integración de voz.
- Coordinación de base de datos y migraciones.
- Coordinación de recuperación histórica.
- Contratos institucionales transversales.

La coordinación no autoriza modificar tareas asignadas a C1
sin registrar previamente la intervención.

## 3. Responsabilidades de SIGA-C1

Áreas de desarrollo principal:

- Organización académica.
- Horarios académicos.
- Gestión de materias y grupos.
- Evaluación docente.
- Reportes académicos de sus módulos.

C1 deberá respetar los contratos publicados por C2.

Los cambios de identidad, permisos, esquemas o rutas
compartidas requieren coordinación previa.

## 4. Asignación de asistentes de IA

Cada asistente recibirá:

- ID de tarea.
- Equipo responsable.
- Identificador de asistente o sesión.
- Módulo asignado.
- Objetivo verificable.
- Archivos o contratos autorizados.
- Dependencias.
- Versión Git inicial.
- Criterio de aceptación.
- Estado de publicación.

No se podrán asumir tareas reservadas por otro responsable.

## 5. Estados de tarea

- PENDIENTE
- ASIGNADA
- EN_DESARROLLO
- BLOQUEADA
- PENDIENTE_PUBLICACION
- PUBLICADA
- CERRADA
- RECUPERACION

## 6. Registro de tareas

Este registro se actualizará con asignaciones reales.

| ID | Equipo | Módulo | Responsable IA | Estado | Commit |
|---|---|---|---|---|---|
| PENDIENTE | SIGA-C1 | Organización académica | Por registrar | PENDIENTE | - |
| PENDIENTE | SIGA-C1 | Evaluación docente | Por registrar | PENDIENTE | - |
| PENDIENTE | SIGA-C2 | Credencialización y QR | Por registrar | PENDIENTE | - |
| PENDIENTE | SIGA-C2 | Asistente institucional | Por registrar | PENDIENTE | - |
| ARQ-01 | SIGA-C2 | Arquitectura institucional transversal | IA-ARQ-C2 | PENDIENTE_PUBLICACION | - |
| ARQ-03 | SIGA-C2 | Controles arquitectonicos Angular | IA-ARQ-C2 | PENDIENTE_PUBLICACION | - |

Las filas anteriores describen áreas de responsabilidad;
no constituyen asignaciones activas.

## 7. Exclusividad y conflictos

Antes de iniciar una tarea se consultará este registro.

Si dos tareas necesitan modificar un mismo contrato
o recurso sensible, deberá acordarse una secuencia.

No se permite tomar silenciosamente una tarea ajena.

Una transferencia requiere checkpoint de continuidad.

## 8. Publicación y sincronización

Cada incremento verificado deberá publicarse en GitHub
con la autorización correspondiente.

Antes de publicar:

1. Verificar origin y rama main.
2. Consultar el HEAD real de GitHub.
3. Identificar cambios locales y commits exclusivos.
4. Comprobar conflictos de asignación.
5. Ejecutar pruebas focalizadas.
6. Registrar checkpoint.
7. Publicar solo los archivos autorizados.
8. Confirmar el commit publicado.
9. Informar a los demás equipos.

## 9. Recuperación histórica

El trabajo perdido o no publicado tendrá tareas
específicas de recuperación.

La recuperación comienza con diagnóstico de solo lectura
y no permite sobrescribir código vigente.

## 10. Gobernanza del registro

SIGA-C2 coordina las asignaciones transversales.

Cada equipo registra sus propios avances.

La modificación de una asignación activa requiere
acuerdo documentado y checkpoint.

Este documento no sustituye los controles técnicos
de concurrencia y publicación de GitHub.

## 11. Colaboración y ramas de Manuel

Manuel es colaborador independiente con ramas
de desarrollo existentes que deben respetarse.

Sus ramas no se reasignan ni modifican por
aplicar las reglas locales de SIGA-C1/C2.

Las tareas de Manuel se coordinarán antes de
integrar cambios en main.

La comunicación incluirá contrato vigente,
contratos técnicos, dependencias y criterios
de integración.

No se presumirá que sus ramas están desactualizadas
por tener un historial diferente de main.

No se le instalará obligatoriamente el Guardián.

La aceptación de sus avances requerirá revisión
de compatibilidad, validación y checkpoint.
