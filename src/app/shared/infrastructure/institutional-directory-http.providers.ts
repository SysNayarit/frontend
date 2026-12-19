import { HttpClient, HttpParams } from "@angular/common/http";

import {
  inject,
  Injectable,
  type Provider,
} from "@angular/core";

import { map, type Observable } from "rxjs";

import {
  INSTITUTIONAL_DIRECTORY_PORT,
  type InstitutionalDirectoryPort,
  type InstitutionalPage,
  type PersonReference,
  type PersonDetail,
  type PersonUpdateRequest,
  type UserSummary,
  type UserListFilters,
  type UserAccessRestrictions,
  type UserRoleListResponse,
} from "../application/public-api/institutional-directory-port";

function requirePositiveInteger(value: number): number {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new Error("IDENTIFICADOR_O_PAGINA_INVALIDA");
  }

  return value;
}

function personIdentifier(value: string): string {
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      .test(value)
  ) {
    throw new Error("IDENTIFICADOR_PERSONA_INVALIDO");
  }

  return encodeURIComponent(value);
}

function projectPerson(
  person: PersonReference,
): PersonReference {
  return {
    id_persona: person.id_persona,
    num_expediente: person.num_expediente,
    nombres: person.nombres,
    apellido_paterno: person.apellido_paterno,
    apellido_materno: person.apellido_materno,
    estatus: person.estatus,
  };
}

function verifyPerson(
  expected: string,
  person: PersonDetail,
): PersonDetail {
  if (
    typeof person.id_persona !== "string" ||
    person.id_persona.toLowerCase() !== expected.toLowerCase()
  ) {
    throw new Error("IDENTIDAD_PERSONA_NO_COINCIDE");
  }

  return {
    ...projectPerson(person),
    fecha_nacimiento: person.fecha_nacimiento,
    sexo: person.sexo,
    estado_civil: person.estado_civil,
  };
}

function projectUser(user: UserSummary): UserSummary {
  return {
    id: user.id,
    id_persona: user.id_persona,
    name: user.name,
    email: user.email,
    created_at: user.created_at,
    person: user.person === null
      ? null
      : {
          id_persona: user.person.id_persona,
          nombres: user.person.nombres,
          apellido_paterno: user.person.apellido_paterno,
          apellido_materno: user.person.apellido_materno,
        },
    ...(user.roles !== undefined
      ? {
          roles: user.roles.map((role) => ({
            id: role.id,
            code: role.code,
            name: role.name,
          })),
        }
      : {}),
    access_status: user.access_status,
    access_version: user.access_version,
    access_security_blocked: user.access_security_blocked,
    access_suspended_until: user.access_suspended_until,
    access_valid_from: user.access_valid_from,
    access_valid_until: user.access_valid_until,
  };
}

@Injectable()
class InstitutionalDirectoryHttpAdapter
  implements InstitutionalDirectoryPort
{
  private readonly http = inject(HttpClient);

  listPersons(
    page: number,
  ): Observable<InstitutionalPage<PersonReference>> {
    const params = new HttpParams().set(
      "page",
      requirePositiveInteger(page),
    );

    return this.http
      .get<InstitutionalPage<PersonReference>>(
        "/api/personas",
        { params },
      )
      .pipe(
        map((response) => ({
          data: response.data.map(projectPerson),
          meta: response.meta,
        })),
      );
  }

  findPerson(
    idPersona: string,
  ): Observable<PersonDetail> {
    return this.http
      .get<PersonDetail>(
        `/api/personas/${personIdentifier(idPersona)}`,
      )
      .pipe(
        map((person) => verifyPerson(idPersona, person)),
      );
  }

  updatePerson(
    idPersona: string,
    payload: PersonUpdateRequest,
  ): Observable<PersonDetail> {
    const allowed: PersonUpdateRequest = {};

    if (payload.nombres !== undefined) {
      allowed.nombres = payload.nombres;
    }

    if (payload.apellido_paterno !== undefined) {
      allowed.apellido_paterno = payload.apellido_paterno;
    }

    if (payload.apellido_materno !== undefined) {
      allowed.apellido_materno = payload.apellido_materno;
    }

    if (payload.fecha_nacimiento !== undefined) {
      allowed.fecha_nacimiento = payload.fecha_nacimiento;
    }

    if (payload.sexo !== undefined) {
      allowed.sexo = payload.sexo;
    }

    if (payload.estado_civil !== undefined) {
      allowed.estado_civil = payload.estado_civil;
    }

    return this.http
      .patch<PersonDetail>(
        `/api/personas/${personIdentifier(idPersona)}`,
        allowed,
      )
      .pipe(
        map((person) => verifyPerson(idPersona, person)),
      );
  }

  listUsers(
    page: number,
    roleId?: number,
    filters: UserListFilters = {},
  ): Observable<InstitutionalPage<UserSummary>> {
    let params = new HttpParams().set(
      "page",
      requirePositiveInteger(page),
    );

    if (roleId !== undefined) {
      params = params.set(
        "role_id",
        requirePositiveInteger(roleId),
      );
    }

    if (filters.accessStatus) {
      params = params.set(
        "access_status",
        filters.accessStatus,
      );
    }

    if (filters.restriction) {
      params = params.set(
        "restriction",
        filters.restriction,
      );
    }

    return this.http
      .get<InstitutionalPage<UserSummary>>(
        "/api/usuarios",
        { params },
      )
      .pipe(
        map((response) => ({
          data: response.data.map(projectUser),
          meta: response.meta,
        })),
      );
  }

  listUserRoles(
    userId: number,
  ): Observable<UserRoleListResponse> {
    return this.http.get<UserRoleListResponse>(
      `/api/usuarios/${requirePositiveInteger(userId)}/roles`,
    );
  }

  getUserRestrictions(
    userId: number,
  ): Observable<UserAccessRestrictions> {
    return this.http
      .get<UserAccessRestrictions>(
        `/api/usuarios/${requirePositiveInteger(userId)}/restricciones`,
      )
      .pipe(
        map((response) => {
          if (response.id !== userId) {
            throw new Error("IDENTIDAD_USUARIO_NO_COINCIDE");
          }

          return response;
        }),
      );
  }
}

export function provideInstitutionalDirectory(): Provider[] {
  return [
    InstitutionalDirectoryHttpAdapter,
    {
      provide: INSTITUTIONAL_DIRECTORY_PORT,
      useExisting: InstitutionalDirectoryHttpAdapter,
    },
  ];
}