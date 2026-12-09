# CID-SIGA v1.1
## Contrato Institucional de Desarrollo SIGA

**Aprobación:** 2026-12-08
**Aplicación:** SIGA-C1, SIGA-C2 y asistentes de IA.
**Checkpoint inicial:** CID-SIGA-20261208-001
**Checkpoint vigente:** CID-SIGA-20261208-002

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
