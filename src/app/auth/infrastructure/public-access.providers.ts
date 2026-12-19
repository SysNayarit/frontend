import {
  computed,
  inject,
  Injectable,
  type Provider,
} from "@angular/core";

import { map, type Observable } from "rxjs";

import {
  AUTHENTICATION_CONTRACT,
  IDENTITY_CONTRACT,
  type AuthenticationContract,
  type IdentityContract,
  type IdentityReference,
} from "../application/public-api/access-contracts";

import { AuthContextService } from "../auth-context.service";
import { AuthService } from "../auth.service";
import type { AuthenticatedUser } from "../auth.models";

function projectIdentity(
  user: AuthenticatedUser,
): IdentityReference {
  return Object.freeze({
    id: user.id,
    id_persona: user.id_persona,
    name: user.name,
    permissions: Object.freeze([...user.permissions]),
  });
}

@Injectable()
class InstitutionalAccessAdapter
  implements IdentityContract, AuthenticationContract
{
  private readonly context = inject(AuthContextService);
  private readonly auth = inject(AuthService);

  readonly user = computed(() => {
    const user = this.context.user();

    return user === null
      ? null
      : projectIdentity(user);
  });

  get revision(): number {
    return this.context.revision;
  }

  currentIdentity(): IdentityReference | null {
    return this.user();
  }

  hasPermission(permission: string): boolean {
    return this.context.hasPermission(permission);
  }

  allows(permission: string): boolean {
    return this.hasPermission(permission);
  }

  effectivePermissions(): readonly string[] {
    return this.user()?.permissions ?? [];
  }

  ensureCurrent(): Observable<IdentityReference> {
    return this.context.ensureCurrent().pipe(
      map(projectIdentity),
    );
  }

  refresh(): Observable<IdentityReference> {
    return this.context.refresh().pipe(
      map(projectIdentity),
    );
  }

  revalidate(): Observable<IdentityReference> {
    return this.context.revalidate().pipe(
      map(projectIdentity),
    );
  }

  reauthenticate(password: string): Observable<void> {
    return this.auth.reauthenticate(password);
  }
}

export function provideInstitutionalAccess(): Provider[] {
  return [
    InstitutionalAccessAdapter,
    {
      provide: IDENTITY_CONTRACT,
      useExisting: InstitutionalAccessAdapter,
    },
    {
      provide: AUTHENTICATION_CONTRACT,
      useExisting: InstitutionalAccessAdapter,
    },
  ];
}