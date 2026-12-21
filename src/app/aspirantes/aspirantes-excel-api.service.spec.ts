import { provideHttpClient, HttpErrorResponse } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AspirantesExcelApiService } from './infrastructure/aspirantes-excel-api.service';
import { validarRespuestaExcel } from './application/aspirantes-excel.port';

const valido = { tipo: 'INSPECCION_PRELIMINAR_EXCEL', estado: 'SIN_OBSERVACIONES_PRELIMINARES', es_aceptacion: false,
  resumen: { filas_excel: 1, observaciones_excel: 0, observaciones_mostradas: 0 }, hay_mas_observaciones: false, observaciones: [] };

describe('Aspirantes Excel API 15E', () => {
  let api: AspirantesExcelApiService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(AspirantesExcelApiService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => { http.verify(); TestBed.resetTestingModule(); });
  it('envía únicamente el XLSX después del CSRF', () => {
    let resultado: unknown;
    api.inspeccionar(new File(['ficticio'], 'ejemplo.xlsx')).subscribe(r => resultado = r);
    http.expectOne('/sanctum/csrf-cookie').flush(null);
    const req = http.expectOne('/api/aspirantes/inspecciones/excel');
    expect(req.request.method).toBe('POST');
    const body = req.request.body as FormData;
    expect(Array.from(body.keys())).toEqual(['archivo']);
    expect((body.get('archivo') as File).name).toBe('archivo.xlsx');
    req.flush(valido);
    expect(resultado).toEqual(valido);
  });
  it('rechaza una supuesta aceptación', () => {
    expect(() => validarRespuestaExcel({...valido, es_aceptacion: true})).toThrow();
  });
  it('rechaza un archivo de formato incorrecto sin HTTP', () => {
    let error: unknown;
    api.inspeccionar(new File(['x'], 'archivo.pdf')).subscribe({ error: e => error = e });
    expect(error).toBeInstanceOf(Error);
    http.expectNone('/sanctum/csrf-cookie');
  });
  it('presenta 403 sin reproducir mensajes privados', () => {
    expect(api.mensajeError(new HttpErrorResponse({status: 403, error: {message: 'privado'}}))).toBe('SIGA no autorizó la inspección de Aspirantes.');
  });
  it('mantiene el indicador de observaciones adicionales', () => {
    const observaciones = Array.from({length: 100}, () => ({fila: 2, campo: 'Excel', codigo: 'OBLIGATORIO'}));
    expect(validarRespuestaExcel({...valido, estado: 'OBSERVADA', resumen: {filas_excel: 1, observaciones_excel: 120, observaciones_mostradas: 100}, hay_mas_observaciones: true, observaciones}).observaciones.length).toBe(100);
  });
});
