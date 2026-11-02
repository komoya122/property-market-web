/**
 * GENERATED FROM contracts/openapi.json — JANGAN DIEDIT MANUAL.
 * Jalankan `pnpm types:generate` setelah memperbarui `contracts/openapi.json`.
 */

export interface paths {
  "/health": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Status kesehatan layanan model-api */
    get: operations["getHealth"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/model-info": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Informasi versi model aktif dan cakupan pipeline */
    get: operations["getModelInfo"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/v1/indicators": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Ambil indikator pasar terhitung untuk kode SAL tertentu */
    get: operations["getIndicators"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/v1/forecast": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Hitung proyeksi tren harga dengan batas ketidakpastian dan skenario suku bunga */
    post: operations["createForecast"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
}
export type webhooks = Record<string, never>;
export interface components {
  schemas: {
    /** @enum {string} */
    DataQualityLevel: "complete" | "partial" | "limited";
    HealthResponse: {
      /** @enum {string} */
      status: "ok" | "degraded";
      version: string;
    };
    StateCoverageItem: {
      state: string;
      suburb_count: number;
      data_quality: components["schemas"]["DataQualityLevel"];
      notes: string;
    };
    ModelInfoResponse: {
      model_version: string;
      /** Format: date-time */
      trained_at: string;
      /** @enum {string} */
      pipeline_status: "healthy" | "running" | "degraded";
      coverage_by_state: components["schemas"]["StateCoverageItem"][];
    };
    IndicatorResponse: {
      sal_code: string;
      state: string;
      period: string;
      median_price_aud?: number | null;
      price_growth_1y_pct?: number | null;
      sales_volume_1y?: number | null;
      data_quality: components["schemas"]["DataQualityLevel"];
      quality_notes: string;
    };
    ForecastRequest: {
      sal_code: string;
      horizon_quarters: number;
      /** @default 0 */
      cash_rate_delta_bps: number;
    };
    ForecastPoint: {
      period: string;
      projected_median_aud: number;
      lower_bound_aud: number;
      upper_bound_aud: number;
    };
    ForecastResponse: {
      sal_code: string;
      model_version: string;
      cash_rate_delta_bps: number;
      data_quality: components["schemas"]["DataQualityLevel"];
      points: components["schemas"]["ForecastPoint"][];
      methodology_note: string;
    };
  };
  responses: never;
  parameters: never;
  requestBodies: never;
  headers: never;
  pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
  getHealth: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Layanan sehat */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["HealthResponse"];
        };
      };
    };
  };
  getModelInfo: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Metadata model aktif */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ModelInfoResponse"];
        };
      };
      /** @description Token internal tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
    };
  };
  getIndicators: {
    parameters: {
      query: {
        sal_code: string;
        period?: string;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Indikator pasar wilayah */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["IndicatorResponse"];
        };
      };
      /** @description Token internal tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      /** @description Wilayah tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
    };
  };
  createForecast: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ForecastRequest"];
      };
    };
    responses: {
      /** @description Hasil proyeksi dengan rentang ketidakpastian */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ForecastResponse"];
        };
      };
      /** @description Token internal tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      /** @description Parameter skenario di luar batas valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
    };
  };
}

