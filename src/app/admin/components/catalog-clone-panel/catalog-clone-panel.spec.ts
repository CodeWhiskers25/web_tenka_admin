import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { of } from 'rxjs';
import * as fc from 'fast-check';
import { CatalogClonePanel } from './catalog-clone-panel';
import { BranchSelector } from '../branch-selector/branch-selector';
import { CatalogCloneService } from '../../services/catalog-clone-service';
import { CompanyService } from '../../services/company-service';
import { UserService } from '../../services/user-service';
import { MainService } from '../../../shared/services/main-service';
import { CloneResult } from '../../interfaces/clone-result.interface';
import { CLONE_MODIFIERS_NOTICE } from '../../constants/clone-modifiers-notice.constant';
import { CatalogKind } from '../../type/catalog-kind.type';

describe('CatalogClonePanel', () => {
  const numRuns = 100;
  const missingImageText = 'La copia del producto no incluye imagen. Puedes subirla desde la sucursal.';
  let checkProductImage: jasmine.Spy;

  const buildResult = (kind: CatalogKind): CloneResult => ({
    kind,
    sourceId: 1,
    targetCompanyId: 20,
    targetBranchName: 'Sucursal Norte',
    copy: {
      id: 99,
      name: 'Copia',
      code: 'C-1',
      description: '',
      unitMeasure: 'UN',
      isActive: false,
      clonedFromId: 1,
      components: [],
    },
  });

  const createPanel = (kind: CatalogKind): ComponentFixture<CatalogClonePanel> => {
    const fixture = TestBed.createComponent(CatalogClonePanel);
    fixture.componentRef.setInput('kind', kind);
    fixture.componentRef.setInput('companyId', 10);
    fixture.detectChanges();
    return fixture;
  };

  const noticeText = (fixture: ComponentFixture<CatalogClonePanel>): string =>
    ((fixture.nativeElement as HTMLElement).textContent ?? '').replace(/\s+/g, ' ');

  beforeEach(async () => {
    checkProductImage = jasmine.createSpy('checkProductImage');
    await TestBed.configureTestingModule({
      imports: [CatalogClonePanel],
      providers: [
        { provide: CompanyService, useValue: { getBranches: () => of({ branches: [] }) } },
        { provide: CatalogCloneService, useValue: { clone: jasmine.createSpy('clone'), checkProductImage } },
        { provide: UserService, useValue: { hasPermission: () => signal(true) } },
        { provide: MainService, useValue: { errorModal: jasmine.createSpy('errorModal') } },
      ],
    }).compileComponents();
  });

  it('Feature: catalog-clone-to-branches, Property 10: la última acción gana, con un único selector abierto para la última fila activada', () => {
    const rowArbitrary = fc.record({
      id: fc.integer({ min: 1, max: 100000 }),
      name: fc.stringMatching(/^[A-Za-z0-9]{1,12}$/),
    });
    fc.assert(
      fc.property(fc.array(rowArbitrary, { minLength: 1, maxLength: 10 }), (rows) => {
        const fixture = createPanel('category');
        rows.forEach((row) => {
          fixture.componentInstance.open(row);
          fixture.detectChanges();
        });
        const selectors = fixture.debugElement.queryAll(By.directive(BranchSelector));
        const last = rows[rows.length - 1];
        const source = selectors.length === 1 ? selectors[0].componentInstance.source() : null;
        fixture.destroy();
        return source !== null && source.id === last.id && source.name === last.name;
      }),
      { numRuns }
    );
  });

  it('muestra el aviso de imagen cuando la consulta responde 404', () => {
    checkProductImage.and.returnValue(of(false));
    const fixture = createPanel('product');
    fixture.componentInstance.onCloned(buildResult('product'));
    fixture.detectChanges();
    expect(checkProductImage).toHaveBeenCalledOnceWith(20, 99);
    expect(fixture.componentInstance.cloneResult()).not.toBeNull();
    expect(noticeText(fixture)).toContain(missingImageText);
  });

  it('omite el aviso de imagen cuando la consulta responde 200', () => {
    checkProductImage.and.returnValue(of(true));
    const fixture = createPanel('product');
    fixture.componentInstance.onCloned(buildResult('product'));
    fixture.detectChanges();
    expect(noticeText(fixture)).not.toContain(missingImageText);
  });

  it('omite el aviso de imagen y conserva el resultado cuando la consulta responde 500', () => {
    checkProductImage.and.returnValue(of(null));
    const fixture = createPanel('product');
    fixture.componentInstance.onCloned(buildResult('product'));
    fixture.detectChanges();
    expect(noticeText(fixture)).not.toContain(missingImageText);
    expect(fixture.componentInstance.cloneResult()).not.toBeNull();
  });

  it('no consulta la imagen cuando el clonado no responde 201', () => {
    const fixture = createPanel('product');
    fixture.componentInstance.open({ id: 1, name: 'Producto' });
    fixture.componentInstance.onStaleItem();
    fixture.detectChanges();
    expect(checkProductImage).not.toHaveBeenCalled();
    expect(fixture.componentInstance.cloneResult()).toBeNull();
    expect(fixture.componentInstance.showImageNotice()).toBeFalse();
  });

  it('no consulta la imagen cuando el elemento clonado no es un producto', () => {
    const fixture = createPanel('category');
    fixture.componentInstance.onCloned(buildResult('category'));
    expect(checkProductImage).not.toHaveBeenCalled();
  });
  it('muestra el aviso de clonado de modificadores en un producto con modificadores', () => {
    const fixture = createPanel('product');
    fixture.componentInstance.open({ id: 1, name: 'Hamburguesa', modifiers: [{ id: 5 }] } as never);
    fixture.detectChanges();
    expect(fixture.componentInstance.hasModifiers()).toBeTrue();
    expect(noticeText(fixture)).toContain(CLONE_MODIFIERS_NOTICE);
  });
  it('omite el aviso de modificadores en un producto sin modificadores', () => {
    const fixture = createPanel('product');
    fixture.componentInstance.open({ id: 1, name: 'Agua', modifiers: [] } as never);
    fixture.detectChanges();
    expect(fixture.componentInstance.hasModifiers()).toBeFalse();
    expect(noticeText(fixture)).not.toContain(CLONE_MODIFIERS_NOTICE);
  });
  it('omite el aviso de modificadores en una categoría', () => {
    const fixture = createPanel('category');
    fixture.componentInstance.open({ id: 1, name: 'Bebidas', modifiers: [{ id: 5 }] } as never);
    fixture.detectChanges();
    expect(fixture.componentInstance.hasModifiers()).toBeFalse();
    expect(noticeText(fixture)).not.toContain(CLONE_MODIFIERS_NOTICE);
  });
});
