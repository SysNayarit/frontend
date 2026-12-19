import { inject, Injectable } from "@angular/core";
import type { Observable } from "rxjs";

import {
  IDENTITY_CONTRACT,
} from "../../../auth/application/public-api/access-contracts";

import {
  INSTITUTIONAL_DIRECTORY_PORT,
  type InstitutionalPage,
  type UserSummary,
  type UserListFilters,
  type UserRoleListResponse,
  type UserAccessRestrictions,
} from "../../../shared/application/public-api/institutional-directory-port";

export type {
  InstitutionalPage,
  UserSummary,
  UserRole,
  UserAccessStatus,
  UserListFilters,
  UserRoleListResponse,
  UserAccessRestrictions,
} from "../../../shared/application/public-api/institutional-directory-port";

@Injectable({
  providedIn: "root",
})
export class UserContract {
  private readonly identity = inject(IDENTITY_CONTRACT);

  private readonly directory = inject(
    INSTITUTIONAL_DIRECTORY_PORT,
  );

  currentUserId(): number | null {
    return this.identity.currentIdentity()?.id ?? null;
  }

  list(
    page = 1,
    roleId?: number,
    filters: UserListFilters = {},
  ): Observable<InstitutionalPage<UserSummary>> {
    return this.directory.listUsers(
      page,
      roleId,
      filters,
    );
  }

  listRoles(
    userId: number,
  ): Observable<UserRoleListResponse> {
    return this.directory.listUserRoles(userId);
  }

  getRestrictions(
    userId: number,
  ): Observable<UserAccessRestrictions> {
    return this.directory.getUserRestrictions(userId);
  }
}