import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ASPIRANTES_ACEPTADOS } from './application/aspirantes-aceptados.port';
import { ASPIRANTES_RECEPCION, type AccionRecepcion } from './application/aspirantes-recepcion.port';
import { ASPIRANTES_API_PROVIDERS } from './infrastructure/aspirantes-api.providers';

const aceptados = '/api/aspirantes/aceptados';
const recepcion = '/api/aspirantes/recepcion-lotes';
const id = '11111111-1111-4111-8111-111111111111';
const proceso = '22222222-2222-4222-8222-222222222222';

describe('Adaptadores HTTP de Aspirantes', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), ...ASPIRANTES_API_PROVIDERS],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    try { http.verify(); } finally { TestBed.resetTestingModule(); }
  });

  it('conserva capacidades, CSRF, búsqueda, ficha y descarga documental', () => {
    const api = TestBed.inject(ASPIRANTES_ACEPTADOS);
    api.capacidades().subscribe();
    http.expectOne({method: 'GET', url: aceptados + '/capacidades'}).flush({consulta: false, documentos: false, descarga: false});
    api.csrf().subscribe();
    http.expectOne({method: 'GET', url: '/sanctum/csrf-cookie'}).flush(null);
    api.buscar('FICTICIO').subscribe();
    const buscar = http.expectOne({method: 'POST', url: aceptados + '/buscar'});
    expect(buscar.request.body).toEqual({consulta: 'FICTICIO'});
    buscar.flush({resultados: [], hay_mas: false});
    api.ficha(id).subscribe();
    http.expectOne({method: 'GET', url: aceptados + '/' + id}).flush({});
    for (const descargar of [false, true]) {
      api.documento(id, descargar).subscribe();
      const pdf = http.expectOne({method: 'GET', url: aceptados + '/documentos/' + id + '/' + (descargar ? 'descargar' : 'consultar')});
      expect(pdf.request.responseType).toBe('blob');
      pdf.flush(new Blob(['ficticio'], {type: 'application/pdf'}));
    }
  });

  it('conserva recepción, revisión, historial, carga y acciones', () => {
    const api = TestBed.inject(ASPIRANTES_RECEPCION);
    const data = new FormData();
    data.append('archivo', new Blob(['ficticio']), 'archivo.xlsx');
    api.consultar().subscribe();
    http.expectOne({method: 'GET', url: recepcion}).flush({});
    api.csrf().subscribe();
    http.expectOne({method: 'GET', url: '/sanctum/csrf-cookie'}).flush(null);
    api.iniciar(proceso, '', data).subscribe();
    const inicio = http.expectOne({method: 'POST', url: recepcion + '/procesos/' + proceso});
    expect(inicio.request.body).toBe(data);
    inicio.flush({});
    api.iniciar(proceso, id, data).subscribe();
    const revision = http.expectOne({method: 'POST', url: recepcion + '/procesos/' + proceso + '/revision/' + id});
    expect(revision.request.body).toBe(data);
    revision.flush({});
    api.enviarPdf(id, data).subscribe();
    const pdf = http.expectOne({method: 'POST', url: recepcion + '/' + id + '/pdf'});
    expect(pdf.request.body).toBe(data);
    pdf.flush({});
    api.revision(id).subscribe();
    http.expectOne({method: 'GET', url: recepcion + '?revision=' + id}).flush({});
    api.historial().subscribe();
    http.expectOne({method: 'GET', url: recepcion + '/historial'}).flush({});
    const acciones: AccionRecepcion[] = ['cerrar', 'persistir', 'aceptar', 'archivar', 'rechazar', 'descartar'];
    for (const accion of acciones) {
      api.operar(id, accion).subscribe();
      const operacion = http.expectOne({method: 'POST', url: recepcion + '/' + id + '/' + accion});
      expect(operacion.request.body).toBeNull();
      operacion.flush({});
    }
  });
});
