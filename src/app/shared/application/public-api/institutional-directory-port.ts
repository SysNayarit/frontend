import { InjectionToken } from "@angular/core";
import type { Observable } from "rxjs";

export interface InstitutionalPageMeta {
  current_page: number;
  per_page: number;
  last_page: number;
  total: number;
}

export interface InstitutionalPage<T> {
  data: T[];
  meta: InstitutionalPageMeta;
}

export interface PersonReference {
  id_persona: string;
  num_expediente: string;
  nombres: string;
  apellido_paterno: string | null;
  apellido_materno: string | null;
  estatus: string;
}

export interface PersonDetail extends PersonReference {
  fecha_nacimiento: string | null;
  sexo: string | null;
  estado_civil: string | null;
}

export interface PersonUpdateRequest {
  nombres?: string;
  apellido_paterno?: string | null;
  apellido_materno?: string | null;
  fecha_nacimiento?: string | null;
  sexo?: string | null;
  estado_civil?: string | null;
}

export type UserAccessStatus =
  | "PENDIENTE"
  | "HABILITADO"
  | "DESHABILITADO";

export interface UserRole {
  id: number;
  code: string;
  name: string;
}

export interface UserPersonReference {
  id_persona: string;
  nombres: string;
  apellido_paterno: string | null;
  apellido_materno: string | null;
}

export interface UserSummary {
  id: number;
  id_persona: string | null;
  name: string;
  email: string;
  created_at: string;
  person: UserPersonReference | null;
  roles?: readonly UserRole[];
  access_status?: UserAccessStatus;
  access_version?: number;
  access_security_blocked?: boolean;
  access_suspended_until?: string | null;
  access_valid_from?: string | null;
  access_valid_until?: string | null;
}

export interface UserListFilters {
  accessStatus?: string;
  restriction?: string;
}

export interface UserAccessRestrictions {
  id: number;
  access_status: string;
  access_version: number;
  access_security_blocked: boolean;
  access_suspended_until: string | null;
  access_valid_from: string | null;
  access_valid_until: string | null;
}

export interface UserRoleListResponse {
  data: UserRole[];
  meta?: {
    total_roles: number;
  };
}

export interface InstitutionalDirectoryPort {
  listPersons(
    page: number,
  ): Observable<InstitutionalPage<PersonReference>>;

  findPerson(
    idPersona: string,
  ): Observable<PersonDetail>;

  updatePerson(
    idPersona: string,
    payload: PersonUpdateRequest,
  ): Observable<PersonDetail>;

  listUsers(
    page: number,
    roleId?: number,
    filters?: UserListFilters,
  ): Observable<InstitutionalPage<UserSummary>>;

  listUserRoles(
    userId: number,
  ): Observable<UserRoleListResponse>;

  getUserRestrictions(
    userId: number,
  ): Observable<UserAccessRestrictions>;
}

export const INSTITUTIONAL_DIRECTORY_PORT =
  new InjectionToken<InstitutionalDirectoryPort>(
    "SIGA_INSTITUTIONAL_DIRECTORY_PORT",
  );