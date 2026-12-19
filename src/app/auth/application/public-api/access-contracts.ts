import { InjectionToken, type Signal } from "@angular/core";
import type { Observable } from "rxjs";

export interface IdentityReference {
  readonly id: number;
  readonly id_persona: string | null;
  readonly name: string;
  readonly permissions: readonly string[];
}

export interface IdentityContract {
  readonly user: Signal<IdentityReference | null>;
  currentIdentity(): IdentityReference | null;
}

export interface AuthenticationContract {
  readonly revision: number;

  hasPermission(permission: string): boolean;

  allows(permission: string): boolean;

  effectivePermissions(): readonly string[];

  ensureCurrent(): Observable<IdentityReference>;

  refresh(): Observable<IdentityReference>;

  revalidate(): Observable<IdentityReference>;

  reauthenticate(password: string): Observable<void>;
}

export const IDENTITY_CONTRACT =
  new InjectionToken<IdentityContract>(
    "SIGA_PUBLIC_IDENTITY_CONTRACT",
  );

export const AUTHENTICATION_CONTRACT =
  new InjectionToken<AuthenticationContract>(
    "SIGA_PUBLIC_AUTHENTICATION_CONTRACT",
  );