import { HttpTestingController } from '@angular/common/http/testing';
const EMPTY_CATALOG_PAGE = { categories: [], products: [], total: 0, hasNextPage: false };
export const flushCatalogListRequests = (httpMock: HttpTestingController): void =>
  httpMock
    .match((req) => !req.url.endsWith('/logo'))
    .filter((req) => !req.cancelled)
    .forEach((req) => req.flush(EMPTY_CATALOG_PAGE));
