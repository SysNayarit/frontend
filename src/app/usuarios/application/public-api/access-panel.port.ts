import { InjectionToken, type Type } from "@angular/core";
import type { UserSummary } from "./user-contract";

export type AccessChange = Required<Pick<UserSummary,
  "id" | "id_persona" | "access_status" | "access_version">>;
export const ACCESS_PANEL_VIEW = new InjectionToken<Type<unknown>>("User access view");
