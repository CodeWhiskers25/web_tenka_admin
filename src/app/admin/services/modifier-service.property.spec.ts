import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Observable } from 'rxjs';
import * as fc from 'fast-check';
import { ModifierService } from './modifier-service';
import { environment } from '../../../environments/environment';

type Operation = (service: ModifierService, companyId: number) => Observable<unknown>;

const operations: Record<string, Operation> = {
  getGroups: (s, c) => s.getGroups(c),
  createGroup: (s, c) => s.createGroup(c, { name: 'Grupo' }),
  updateGroup: (s, c) => s.updateGroup(c, 1, { name: 'Grupo' }),
  deleteGroup: (s, c) => s.deleteGroup(c, 1),
  addOption: (s, c) => s.addOption(c, 1, { productId: 2 }),
  updateOption: (s, c) => s.updateOption(c, 1, 2, { isActive: true }),
  removeOption: (s, c) => s.removeOption(c, 1, 2),
  getProductAssignments: (s, c) => s.getProductAssignments(c, 3),
  createAssignment: (s, c) => s.createAssignment(c, 3, { modifierGroupId: 1, minSelection: 0, maxSelection: 1 }),
  updateAssignment: (s, c) => s.updateAssignment(c, 3, 4, { minSelection: 1 }),
  removeAssignment: (s, c) => s.removeAssignment(c, 3, 4),
  validateSelection: (s, c) => s.validateSelection(c, 5, { optionIds: [1] }),
};

describe('Feature: product-modifiers, Property 1: El id de empresa encabeza toda ruta de modificadores', () => {
  let service: ModifierService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ModifierService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('Validates: Requirements 1.2 - toda operación solicita una URL que inicia con baseUrl/modifier/companyId', () => {
    expect(() => fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 2_147_483_647 }),
        fc.constantFrom(...Object.keys(operations)),
        (companyId, operationName) => {
          operations[operationName](service, companyId).subscribe();
          const requests = httpMock.match(() => true);
          const prefix = `${environment.baseUrl}/modifier/${companyId}`;
          const urls = requests.map((request) => request.request.url);
          return (
            urls.length === 1 &&
            (urls[0] === prefix || urls[0].startsWith(`${prefix}/`))
          );
        },
      ),
      { numRuns: 100 },
    )).not.toThrow();
  });
});
