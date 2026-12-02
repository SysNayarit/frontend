import { HttpClient } from "@angular/common/http";
import { firstValueFrom } from "rxjs";

interface SigaCatalogResponse<T> {
  data: T[];
  meta: {
    total: number;
    current_page: number;
    last_page: number;
  };
}

export async function fetchAcademicPages<T>(http: HttpClient, endpoint: string): Promise<T[]> {
    const records: T[] = [];
    let page = 1;
    let totalPages = 1;

    do {
      if (page > 200) {
        throw new Error("LIMITE_PAGINACION_SUPERADO");
      }

      const response = await firstValueFrom(
        http.get<SigaCatalogResponse<T>>(
          `${endpoint}${endpoint.includes("?") ? "&" : "?"}page=${page}&per_page=50`,
        ),
      );

      if (
        !response ||
        !Array.isArray(response.data) ||
        !response.meta ||
        !Number.isInteger(response.meta.last_page) ||
        response.meta.last_page < 1 ||
        response.meta.current_page !== page ||
        (page > 1 && response.meta.last_page !== totalPages)
      ) {
        throw new Error("CONTRATO_CATALOGO_INVALIDO");
      }

      records.push(...response.data);
      totalPages = response.meta.last_page;
      page++;
    } while (page <= totalPages);

    return records;
  }
