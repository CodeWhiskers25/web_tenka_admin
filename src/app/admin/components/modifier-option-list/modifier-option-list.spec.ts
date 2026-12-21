import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { buildModifierGroup } from '../../../shared/testing/build-modifier-group';
import { provideComponentTestDeps } from '../../../shared/testing/provide-component-test-deps';
import { buildPermissions } from '../../../shared/testing/build-permissions';
import { MODIFIER_OPTION_TEXTS } from '../../constants/modifier-option-texts.constant';
import { CategoryService } from '../../services/category-service';
import { ModifierService } from '../../services/modifier-service';
import { ProductService } from '../../services/product-service';
import { UserService } from '../../services/user-service';
import { ModifierOptionList } from './modifier-option-list';

describe('ModifierOptionList', () => {
  const group = buildModifierGroup();
  const httpError = (status: number, msg?: string) =>
    throwError(() => new HttpErrorResponse({ status, error: msg ? [{ msg }] : undefined }));

  let fixture: ComponentFixture<ModifierOptionList>;
  let component: ModifierOptionList;
  let service: Record<'addOption' | 'updateOption' | 'removeOption', jasmine.Spy>;
  let productService: { getProducts: jasmine.Spy };
  let changed: number;
  let failures: string[];

  const element = () => fixture.nativeElement as HTMLElement;

  const setup = (grants: Record<string, string[]>) => {
    service = {
      addOption: jasmine.createSpy('addOption').and.returnValue(of(group)),
      updateOption: jasmine.createSpy('updateOption').and.returnValue(of(group)),
      removeOption: jasmine.createSpy('removeOption').and.returnValue(of({ message: 'ok' })),
    };
    productService = {
      getProducts: jasmine.createSpy('getProducts').and.returnValue(
        of({ products: [{ id: 100, name: 'Picante' }], hasNextPage: false }),
      ),
    };
    TestBed.configureTestingModule({
      imports: [ModifierOptionList],
      providers: [
        ...provideComponentTestDeps(),
        { provide: ModifierService, useValue: service },
        { provide: ProductService, useValue: productService },
        {
          provide: CategoryService,
          useValue: { getCategories: () => of({ categories: [{ id: 9, isSystem: true }], total: 1 }) },
        },
      ],
    });
    TestBed.inject(UserService).permissions.set(buildPermissions(grants));
    fixture = TestBed.createComponent(ModifierOptionList);
    component = fixture.componentInstance;
    changed = 0;
    failures = [];
    component.changed.subscribe(() => changed++);
    component.failed.subscribe(message => failures.push(message));
    fixture.componentRef.setInput('companyId', 1);
    fixture.componentRef.setInput('group', group);
    fixture.detectChanges();
  };

  describe('flujos con permisos completos', () => {
    beforeEach(() => setup({ modifier_option: ['R', 'C', 'U', 'D'] }));

    it('lista las opciones del grupo', () => {
      expect(element().textContent).toContain('Picante');
      expect(element().textContent).toContain('Suave');
    });

    it('carga los productos de la categoría de sistema al abrir el selector', () => {
      component.openSelector();
      expect(productService.getProducts).toHaveBeenCalledWith(1, 1, 10, '', '', true, false, 9);
      expect(component.productOptions()).toEqual([{ value: 100, label: 'Picante' }]);
    });

    it('agrega la opción seleccionada, cierra el selector y notifica el cambio', () => {
      component.openSelector();
      component.productControl.setValue(100);
      component.confirmAdd();
      expect(service.addOption).toHaveBeenCalledWith(1, group.id, { productId: 100 });
      expect(component.isAdding()).toBeFalse();
      expect(changed).toBe(1);
    });

    it('no agrega sin producto seleccionado', () => {
      component.confirmAdd();
      expect(service.addOption).not.toHaveBeenCalled();
    });

    it('mapea 409 al agregar a opción duplicada', () => {
      service.addOption.and.callFake(() => httpError(409));
      component.productControl.setValue(100);
      component.confirmAdd();
      expect(failures).toEqual([MODIFIER_OPTION_TEXTS.duplicateOption]);
      expect(changed).toBe(0);
    });

    it('mapea 422 al agregar a categoría inválida', () => {
      service.addOption.and.callFake(() => httpError(422));
      component.productControl.setValue(100);
      component.confirmAdd();
      expect(failures).toEqual([MODIFIER_OPTION_TEXTS.invalidCategory]);
    });

    it('mapea 404 al agregar usando el mensaje de la API y recarga', () => {
      service.addOption.and.callFake(() => httpError(404, 'El grupo no existe'));
      component.productControl.setValue(100);
      component.confirmAdd();
      expect(failures).toEqual(['El grupo no existe']);
      expect(changed).toBe(1);
    });

    it('activa o desactiva una opción', () => {
      component.setActive(group.options[0], false);
      expect(service.updateOption).toHaveBeenCalledWith(1, group.id, group.options[0].id, { isActive: false });
      expect(changed).toBe(1);
    });

    it('pide confirmación antes de quitar y cancelar no llama al servicio', () => {
      component.askRemove(group.options[0]);
      fixture.detectChanges();
      expect(element().querySelector('modal-custom')).not.toBeNull();
      component.cancelRemove();
      expect(component.optionToRemove()).toBeNull();
      expect(service.removeOption).not.toHaveBeenCalled();
    });

    it('confirmar quita la opción y notifica el cambio', () => {
      component.askRemove(group.options[0]);
      component.confirmRemove();
      expect(service.removeOption).toHaveBeenCalledWith(1, group.id, group.options[0].id);
      expect(component.optionToRemove()).toBeNull();
      expect(changed).toBe(1);
    });

    it('mapea 404 al quitar mostrando el error y recargando', () => {
      service.removeOption.and.callFake(() => httpError(404, 'La opción no existe'));
      component.askRemove(group.options[0]);
      component.confirmRemove();
      expect(failures).toEqual(['La opción no existe']);
      expect(component.optionToRemove()).toBeNull();
      expect(changed).toBe(1);
    });
  });

  describe('visibilidad por permiso de modifier_option', () => {
    it('oculta agregar, activar y quitar con solo lectura', () => {
      setup({ modifier_option: ['R'] });
      expect(element().textContent).not.toContain(MODIFIER_OPTION_TEXTS.addOption);
      expect(element().querySelector('switch-custom')).toBeNull();
      expect(element().querySelector('.icon-trash')).toBeNull();
    });

    it('muestra agregar, activar y quitar con permisos C, U y D', () => {
      setup({ modifier_option: ['R', 'C', 'U', 'D'] });
      expect(element().textContent).toContain(MODIFIER_OPTION_TEXTS.addOption);
      expect(element().querySelector('switch-custom')).not.toBeNull();
      expect(element().querySelector('.icon-trash')).not.toBeNull();
    });

    it('no usa permisos de modifier_group para las acciones de opciones', () => {
      setup({ modifier_group: ['C', 'U', 'D'] });
      expect(element().textContent).not.toContain(MODIFIER_OPTION_TEXTS.addOption);
      expect(element().querySelector('.icon-trash')).toBeNull();
    });
  });
});
