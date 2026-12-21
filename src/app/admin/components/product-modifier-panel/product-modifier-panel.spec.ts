import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { of, throwError } from 'rxjs';
import { provideComponentTestDeps } from '../../../shared/testing/provide-component-test-deps';
import { buildPermissions } from '../../../shared/testing/build-permissions';
import { PRODUCT_MODIFIER_TEXTS } from '../../constants/product-modifier-texts.constant';
import { Category } from '../../interfaces/category.interface';
import { ModifierGroup } from '../../interfaces/modifier-group.interface';
import { Product } from '../../interfaces/product.interface';
import { ProductModifier } from '../../interfaces/product-modifier.interface';
import { CategoryService } from '../../services/category-service';
import { ModifierService } from '../../services/modifier-service';
import { UserService } from '../../services/user-service';
import { ProductModifierForm } from '../product-modifier-form/product-modifier-form';
import { ProductModifierPanel } from './product-modifier-panel';

const SYSTEM_CATEGORY_ID = 99;

const regularProduct = { id: 5, name: 'Hamburguesa', category: { id: 3, name: 'Comidas' } } as unknown as Product;
const systemProduct = { id: 6, name: 'Queso', category: { id: SYSTEM_CATEGORY_ID, name: 'Modificadores' } } as unknown as Product;

const assignment: ProductModifier = {
  assignmentId: 11,
  groupId: 1,
  groupName: 'Salsas',
  minSelection: 1,
  maxSelection: 2,
  isRequired: true,
  options: [{ id: 1, productId: 20, name: 'Mayonesa' }],
};

const groups: ModifierGroup[] = [
  { id: 1, name: 'Salsas', isActive: true, options: [{ id: 1, productId: 20, name: 'Mayonesa' }] },
  {
    id: 2,
    name: 'Extras',
    isActive: true,
    options: [
      { id: 2, productId: 21, name: 'Tocino' },
      { id: 3, productId: 22, name: 'Queso' },
    ],
  },
];

const httpError = (status: number, error: unknown = null) => new HttpErrorResponse({ status, error });

describe('ProductModifierPanel', () => {
  let fixture: ComponentFixture<ProductModifierPanel>;
  let modifierService: jasmine.SpyObj<ModifierService>;

  const element = () => fixture.nativeElement as HTMLElement;
  const findButton = (text: string) =>
    Array.from(element().querySelectorAll('button')).find((button) => button.textContent?.includes(text));

  const render = (grants: Record<string, string[]>, product: Product = regularProduct) => {
    TestBed.inject(UserService).permissions.set(buildPermissions(grants));
    fixture = TestBed.createComponent(ProductModifierPanel);
    fixture.componentRef.setInput('companyId', 1);
    fixture.componentRef.setInput('product', product);
    fixture.detectChanges();
  };

  const emitSubmitted = (body: { modifierGroupId: number; minSelection: number; maxSelection: number }) => {
    fixture.debugElement.query(By.directive(ProductModifierForm)).componentInstance.submitted.emit(body);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    modifierService = jasmine.createSpyObj<ModifierService>('ModifierService', [
      'getGroups',
      'getProductAssignments',
      'createAssignment',
      'updateAssignment',
      'removeAssignment',
    ]);
    modifierService.getGroups.and.returnValue(of(groups));
    modifierService.getProductAssignments.and.returnValue(of([assignment]));
    modifierService.createAssignment.and.returnValue(of(assignment));
    modifierService.updateAssignment.and.returnValue(of(assignment));
    modifierService.removeAssignment.and.returnValue(of({ msg: 'ok' }));

    await TestBed.configureTestingModule({
      imports: [ProductModifierPanel],
      providers: [
        ...provideComponentTestDeps(),
        { provide: ModifierService, useValue: modifierService },
        {
          provide: CategoryService,
          useValue: {
            getCategories: () =>
              of({ categories: [{ id: SYSTEM_CATEGORY_ID, name: 'Modificadores', isSystem: true } as Category] }),
          },
        },
      ],
    }).compileComponents();
  });

  describe('visibilidad', () => {
    it('lista las asignaciones del producto con límites y obligatoriedad', () => {
      render({ product_modifier: ['R'] });
      expect(modifierService.getProductAssignments).toHaveBeenCalledWith(1, 5);
      expect(element().textContent).toContain('Salsas');
      expect(element().textContent).toContain('Mayonesa');
      expect(element().textContent).toContain(PRODUCT_MODIFIER_TEXTS.required);
    });

    it('queda oculto sin permiso R de product_modifier y no consulta asignaciones', () => {
      render({ product: ['R'] });
      expect(element().querySelector('.product-modifier-panel')).toBeNull();
      expect(modifierService.getProductAssignments).not.toHaveBeenCalled();
    });

    it('queda oculto para productos de la categoría de sistema', () => {
      render({ product_modifier: ['R', 'C', 'U', 'D'] }, systemProduct);
      expect(element().querySelector('.product-modifier-panel')).toBeNull();
      expect(modifierService.getProductAssignments).not.toHaveBeenCalled();
    });

    it('con solo R no muestra asignar, editar ni quitar', () => {
      render({ product_modifier: ['R'] });
      expect(findButton(PRODUCT_MODIFIER_TEXTS.assign)).toBeUndefined();
      expect(element().querySelector('.icon-edit')).toBeNull();
      expect(element().querySelector('.icon-trash')).toBeNull();
    });

    it('con C muestra solo asignar', () => {
      render({ product_modifier: ['R', 'C'] });
      expect(findButton(PRODUCT_MODIFIER_TEXTS.assign)).toBeDefined();
      expect(element().querySelector('.icon-edit')).toBeNull();
      expect(element().querySelector('.icon-trash')).toBeNull();
    });

    it('con U muestra solo editar', () => {
      render({ product_modifier: ['R', 'U'] });
      expect(findButton(PRODUCT_MODIFIER_TEXTS.assign)).toBeUndefined();
      expect(element().querySelector('.icon-edit')).not.toBeNull();
      expect(element().querySelector('.icon-trash')).toBeNull();
    });

    it('con D muestra solo quitar', () => {
      render({ product_modifier: ['R', 'D'] });
      expect(findButton(PRODUCT_MODIFIER_TEXTS.assign)).toBeUndefined();
      expect(element().querySelector('.icon-edit')).toBeNull();
      expect(element().querySelector('.icon-trash')).not.toBeNull();
    });
  });

  describe('asignar', () => {
    beforeEach(() => {
      render({ product_modifier: ['R', 'C', 'U', 'D'] });
    });

    it('abre el formulario solo con grupos activos aún no asignados', () => {
      findButton(PRODUCT_MODIFIER_TEXTS.assign)!.click();
      fixture.detectChanges();
      const form = fixture.debugElement.query(By.directive(ProductModifierForm)).componentInstance as ProductModifierForm;
      expect(form.groups().map((group) => group.id)).toEqual([2]);
    });

    it('crea la asignación, cierra el formulario y recarga la lista', () => {
      findButton(PRODUCT_MODIFIER_TEXTS.assign)!.click();
      fixture.detectChanges();
      emitSubmitted({ modifierGroupId: 2, minSelection: 0, maxSelection: 1 });
      expect(modifierService.createAssignment).toHaveBeenCalledWith(1, 5, {
        modifierGroupId: 2,
        minSelection: 0,
        maxSelection: 1,
      });
      expect(fixture.debugElement.query(By.directive(ProductModifierForm))).toBeNull();
      expect(modifierService.getProductAssignments).toHaveBeenCalledTimes(2);
    });

    it('mapea 409 al mensaje de grupo ya asignado y mantiene el formulario', () => {
      modifierService.createAssignment.and.returnValue(throwError(() => httpError(409)));
      findButton(PRODUCT_MODIFIER_TEXTS.assign)!.click();
      fixture.detectChanges();
      emitSubmitted({ modifierGroupId: 2, minSelection: 0, maxSelection: 1 });
      expect(fixture.debugElement.query(By.directive(ProductModifierForm))).not.toBeNull();
      expect(element().textContent).toContain(PRODUCT_MODIFIER_TEXTS.alreadyAssigned);
    });

    it('muestra los mensajes msg de un 400 del backend', () => {
      modifierService.createAssignment.and.returnValue(
        throwError(() => httpError(400, [{ msg: 'maxSelection excede las opciones activas' }])),
      );
      findButton(PRODUCT_MODIFIER_TEXTS.assign)!.click();
      fixture.detectChanges();
      emitSubmitted({ modifierGroupId: 2, minSelection: 0, maxSelection: 5 });
      expect(element().textContent).toContain('maxSelection excede las opciones activas');
    });
  });

  describe('editar', () => {
    beforeEach(() => {
      render({ product_modifier: ['R', 'C', 'U', 'D'] });
    });

    it('actualiza solo los límites de la asignación', () => {
      (element().querySelector('.icon-edit') as HTMLElement).click();
      fixture.detectChanges();
      emitSubmitted({ modifierGroupId: 1, minSelection: 0, maxSelection: 1 });
      expect(modifierService.updateAssignment).toHaveBeenCalledWith(1, 5, 11, { minSelection: 0, maxSelection: 1 });
      expect(modifierService.createAssignment).not.toHaveBeenCalled();
    });

    it('mapea 400 al editar y conserva el formulario abierto', () => {
      modifierService.updateAssignment.and.returnValue(
        throwError(() => httpError(400, [{ msg: 'minSelection mayor que maxSelection' }])),
      );
      (element().querySelector('.icon-edit') as HTMLElement).click();
      fixture.detectChanges();
      emitSubmitted({ modifierGroupId: 1, minSelection: 3, maxSelection: 1 });
      expect(fixture.debugElement.query(By.directive(ProductModifierForm))).not.toBeNull();
      expect(element().textContent).toContain('minSelection mayor que maxSelection');
    });
  });

  describe('quitar', () => {
    beforeEach(() => {
      render({ product_modifier: ['R', 'C', 'U', 'D'] });
    });

    it('pide confirmación y no elimina hasta confirmar', () => {
      (element().querySelector('.icon-trash') as HTMLElement).click();
      fixture.detectChanges();
      expect(element().textContent).toContain(PRODUCT_MODIFIER_TEXTS.confirmRemove);
      expect(modifierService.removeAssignment).not.toHaveBeenCalled();
    });

    it('elimina la asignación al confirmar y recarga la lista', () => {
      (element().querySelector('.icon-trash') as HTMLElement).click();
      fixture.detectChanges();
      const modal = element().querySelector('modal-custom') as HTMLElement;
      const confirm = Array.from(modal.querySelectorAll('button')).find((button) =>
        button.textContent?.includes(PRODUCT_MODIFIER_TEXTS.remove),
      )!;
      confirm.click();
      fixture.detectChanges();
      expect(modifierService.removeAssignment).toHaveBeenCalledWith(1, 5, 11);
      expect(element().querySelector('modal-custom')).toBeNull();
      expect(modifierService.getProductAssignments).toHaveBeenCalledTimes(2);
    });

    it('muestra el error del servidor y recarga si la eliminación falla con 500', () => {
      modifierService.removeAssignment.and.returnValue(throwError(() => httpError(500)));
      (element().querySelector('.icon-trash') as HTMLElement).click();
      fixture.detectChanges();
      const modal = element().querySelector('modal-custom') as HTMLElement;
      Array.from(modal.querySelectorAll('button'))
        .find((button) => button.textContent?.includes(PRODUCT_MODIFIER_TEXTS.remove))!
        .click();
      fixture.detectChanges();
      expect(element().textContent).toContain(PRODUCT_MODIFIER_TEXTS.serverError);
      expect(modifierService.getProductAssignments).toHaveBeenCalledTimes(2);
    });
  });
});
