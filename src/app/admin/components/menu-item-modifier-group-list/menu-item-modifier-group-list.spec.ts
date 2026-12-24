import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { MenuItemModifierGroupList } from './menu-item-modifier-group-list';
import { provideComponentTestDeps } from '../../../shared/testing/provide-component-test-deps';
import { buildPermissions } from '../../../shared/testing/build-permissions';
import { MenuItemModifierGroupService } from '../../services/menu-item-modifier-group-service';
import { ProductService } from '../../services/product-service';
import { UserService } from '../../services/user-service';
import { MenuItem } from '../../interfaces/menu-item.interface';
import { ProductResponse } from '../../interfaces/product-response.interface';

const item: MenuItem = {
  id: 21,
  menuCategoryId: 12,
  productId: 200,
  price: 18000,
  isActive: true,
  modifierGroups: [
    {
      id: 3,
      name: 'Adiciones',
      minSelection: 0,
      maxSelection: 3,
      isRequired: false,
      isActive: true,
      options: [{ id: 8, productId: 310, productName: 'Tocineta', price: 5000, isActive: true }],
    },
  ],
};

describe('MenuItemModifierGroupList', () => {
  let fixture: ComponentFixture<MenuItemModifierGroupList>;
  let component: MenuItemModifierGroupList;
  let service: jasmine.SpyObj<MenuItemModifierGroupService>;
  let productService: jasmine.SpyObj<ProductService>;

  const render = (grants: Record<string, string[]>) => {
    TestBed.inject(UserService).permissions.set(buildPermissions(grants));
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  beforeEach(async () => {
    service = jasmine.createSpyObj('MenuItemModifierGroupService', ['addGroup', 'updateGroup', 'removeGroup', 'addOption', 'updateOption', 'removeOption']);
    service.addGroup.and.returnValue(of({}));
    service.updateGroup.and.returnValue(of({}));
    service.removeGroup.and.returnValue(of({}));
    productService = jasmine.createSpyObj('ProductService', ['getProducts']);
    productService.getProducts.and.returnValue(
      of({ products: [{ id: 310, code: 'T1', name: 'tocineta' }] } as unknown as ProductResponse),
    );

    await TestBed.configureTestingModule({
      imports: [MenuItemModifierGroupList],
      providers: [
        ...provideComponentTestDeps(),
        { provide: MenuItemModifierGroupService, useValue: service },
        { provide: ProductService, useValue: productService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MenuItemModifierGroupList);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('item', item);
    fixture.componentRef.setInput('companyId', 2);
    fixture.componentRef.setInput('menuId', 7);
  });

  it('muestra el grupo con sus límites y opciones', () => {
    const text = render({ menu_item: ['R'] }).textContent ?? '';
    expect(text).toContain('Adiciones');
    expect(text).toContain('Opcional');
    expect(text).toContain('Tocineta');
    expect(text).toContain('5000.00');
  });

  it('oculta acciones sin permisos', () => {
    const element = render({ menu_item: ['R'] });
    expect(element.textContent).not.toContain('Agregar grupo');
    expect(element.textContent).not.toContain('Agregar opción');
    expect(element.querySelector('[title="Editar"]')).toBeNull();
    expect(element.querySelector('[title="Eliminar"]')).toBeNull();
    expect(element.querySelector('[title="Quitar"]')).toBeNull();
    expect(productService.getProducts).not.toHaveBeenCalled();
  });

  it('muestra las acciones con permisos C, U y D', () => {
    const element = render({ menu_item_modifier: ['C', 'U', 'D'] });
    expect(element.textContent).toContain('Agregar grupo');
    expect(element.textContent).toContain('Agregar opción');
    expect(element.querySelector('[title="Editar"]')).not.toBeNull();
    expect(element.querySelector('[title="Eliminar"]')).not.toBeNull();
    expect(element.querySelector('[title="Quitar"]')).not.toBeNull();
    expect(productService.getProducts).toHaveBeenCalledWith(2, 1, 100, '', '', true, true, undefined, 'modifier');
  });

  it('valida nombre, longitud y rango de selección', () => {
    component.newGroup();
    component.form.patchValue({ name: '' });
    expect(component.form.controls.name.invalid).toBeTrue();
    component.form.patchValue({ name: 'a'.repeat(101) });
    expect(component.form.controls.name.invalid).toBeTrue();
    component.form.patchValue({ name: 'Verduras', minSelection: -1 });
    expect(component.form.controls.minSelection.invalid).toBeTrue();
    component.form.patchValue({ minSelection: 0, maxSelection: 0 });
    expect(component.form.controls.maxSelection.invalid).toBeTrue();
    component.form.patchValue({ minSelection: 3, maxSelection: 2 });
    expect(component.form.hasError('selectionRange')).toBeTrue();
  });

  it('no envía si el formulario es inválido', () => {
    component.newGroup();
    component.form.patchValue({ name: 'Verduras', minSelection: 3, maxSelection: 1 });
    component.onSubmit();
    expect(service.addGroup).not.toHaveBeenCalled();
  });

  it('crea el grupo, cierra el modal y emite changed', () => {
    const emitted = jasmine.createSpy('changed');
    component.changed.subscribe(emitted);
    component.newGroup();
    component.form.patchValue({ name: ' Verduras ', minSelection: 0, maxSelection: 3 });
    component.onSubmit();
    expect(service.addGroup).toHaveBeenCalledWith(2, 7, 12, 21, {
      name: 'Verduras', minSelection: 0, maxSelection: 3, isActive: true,
    });
    expect(component.showModal()).toBeFalse();
    expect(emitted).toHaveBeenCalled();
  });

  it('edita el grupo y emite changed', () => {
    const emitted = jasmine.createSpy('changed');
    component.changed.subscribe(emitted);
    component.editGroup(item.modifierGroups[0]);
    component.form.patchValue({ maxSelection: 2 });
    component.onSubmit();
    expect(service.updateGroup).toHaveBeenCalledWith(2, 7, 12, 21, 3, {
      name: 'Adiciones', minSelection: 0, maxSelection: 2, isActive: true,
    });
    expect(emitted).toHaveBeenCalled();
  });

  it('elimina el grupo y emite changed', () => {
    const emitted = jasmine.createSpy('changed');
    component.changed.subscribe(emitted);
    component.removeGroup(item.modifierGroups[0]);
    expect(service.removeGroup).toHaveBeenCalledWith(2, 7, 12, 21, 3);
    expect(emitted).toHaveBeenCalled();
  });
});
