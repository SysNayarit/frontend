import type { Provider } from '@angular/core';
import { ASPIRANTES_EXCEL } from '../application/aspirantes-excel.port';
import { ASPIRANTES_RECEPCION } from '../application/aspirantes-recepcion.port';
import { ASPIRANTES_ACEPTADOS } from '../application/aspirantes-aceptados.port';
import { AspirantesExcelApiService } from './aspirantes-excel-api.service';
import { AspirantesRecepcionApiService } from './aspirantes-recepcion-api.service';
import { AspirantesAceptadosApiService } from './aspirantes-aceptados-api.service';

export const ASPIRANTES_API_PROVIDERS: Provider[] = [
  { provide: ASPIRANTES_EXCEL, useExisting: AspirantesExcelApiService },
  { provide: ASPIRANTES_RECEPCION, useExisting: AspirantesRecepcionApiService },
  { provide: ASPIRANTES_ACEPTADOS, useExisting: AspirantesAceptadosApiService },
];
