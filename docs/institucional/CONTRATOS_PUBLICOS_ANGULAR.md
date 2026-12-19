# SIGA - Contratos publicos Angular

Contrato institucional: CID-SIGA v1.3
Responsable: SIGA-C2
Etapa: ARQ-05-P03
Checkpoint: CID-SIGA-ARQ-CONTRATOS-ANGULAR-001

## Identidad y autenticacion

Punto publico:

src/app/auth/application/public-api/access-contracts.ts

Exportaciones:

- IdentityReference
- IdentityContract
- AuthenticationContract
- IDENTITY_CONTRACT
- AUTHENTICATION_CONTRACT

Consumir los tokens mediante inject().

La identidad procede de AuthContextService.
No se crean sesiones paralelas.

El identificador id corresponde al Usuario.
El identificador id_persona corresponde a la Persona vinculada.

Las comprobaciones locales de permisos solo gobiernan la interfaz.
Laravel conserva la decision efectiva de autorizacion.

La reautenticacion utiliza el servicio institucional existente.
Los consumidores no deben almacenar contrasenas.

## Personas

Punto publico:

src/app/personas/application/public-api/person-contract.ts

Exportaciones:

- PersonContract
- PersonReference
- PersonDetail
- PersonUpdateRequest
- InstitutionalPage

Operaciones:

- list(page)
- find(idPersona)
- update(idPersona, payload)

Rutas institucionales existentes:

- GET /api/personas
- GET /api/personas/{id_persona}
- PATCH /api/personas/{id_persona}

La consulta conserva el permiso personas.ver.
La actualizacion conserva el permiso personas.actualizar.

No permite alterar identidad, CURP, RFC, roles ni relaciones
mediante el contrato de actualizacion.

No realiza altas, bajas ni reingresos automaticos.

## Usuarios

Punto publico:

src/app/usuarios/application/public-api/user-contract.ts

Exportaciones:

- UserContract
- UserSummary
- UserRole
- UserAccessStatus
- UserListFilters
- UserRoleListResponse
- UserAccessRestrictions
- InstitutionalPage

Operaciones:

- currentUserId()
- list(page, roleId, filters)
- listRoles(userId)
- getRestrictions(userId)

Las consultas conservan los middlewares y permisos Laravel.

El contrato no crea cuentas ni concede roles.
Tampoco habilita, deshabilita o modifica restricciones.

## Separacion de capas

Los contratos Application no importan componentes privados.

Los servicios publicos de Personas y Usuarios utilizan un puerto
institucional tipado de Shared Application.

El adaptador HTTP se encuentra en Shared Infrastructure.

Los proveedores se registran en src/main.ts.

Los servicios y componentes previamente publicados permanecen
intactos para conservar los consumidores existentes.

El adaptador nuevo utiliza las rutas REST ya publicadas.
La eventual unificacion de los servicios anteriores sera
una adecuacion incremental independiente.

## Integracion SIGA-C1

En ARQ-05-P04, los consumidores academicos utilizaran los puntos
publicos anteriores.

No importar directamente:

- auth/auth-context.service.ts
- auth/auth.service.ts
- personas/person.service.ts
- formularios privados de Personas
- paneles privados de Usuarios
- modelos legacy de Usuarios

Los formularios y paneles privados no se reexportan artificialmente
desde Application.

La reutilizacion de los flujos visuales de edicion y administracion
de acceso requiere integracion publica especifica.

No reconstruir las reglas de habilitacion de cuentas, revision
de roles o reautenticacion mediante atajos locales.

Las busquedas remotas de los consumidores deben conservar
switchMap o la utilidad institucional latest-remote-search.

Las excepciones existentes no se modifican en esta etapa.

## Estado

Implementacion fuente y validacion tecnica local.
Operacion autenticada e integracion de consumidores pendientes.
Publicacion sujeta a autorizacion independiente.