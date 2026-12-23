import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { MenuItemModifierList } from './menu-item-modifier-list';
import { provideComponentTestDeps } from '../../../shared/testing/provide-component-test-deps';
import { buildPermissions } from '../../../shared/testing/build-permissions';
import { MenuItemModifierService } from '../../services/menu-item-modifier-service';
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
  modifiers: [
    { id: 4, productId: 301, productName: 'Queso extra', price: 2500, minSelection: 0, maxSelection: 3, isRequired: false, isActive: true },
  ],
};
describe('MenuItemModifierList', () => {
  let fixture: ComponentFixture<MenuItemModifierList>;
  let component: MenuItemModifierList;
  let service: jasmine.SpyObj<MenuItemModifierService>;
  let productService: jasmine.SpyObj<ProductService>;
  const render = (grants: Record<string, string[]>) => {
    TestBed.inject(UserService).permissions.set(buildPermissions(grants));
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };
  beforeEach(async () => {
    service = jasmine.createSpyObj('MenuItemModifierService', ['addModifier', 'updateModifier', 'removeModifier']);
    service.addModifier.and.returnValue(of({}));
    service.updateModifier.and.returnValue(of({}));
    service.removeModifier.and.returnValue(of({}));
    productService = jasmine.createSpyObj('ProductService', ['getProducts']);
    productService.getProducts.and.returnValue(
      of({ products: [{ id: 301, code: 'Q1', name: 'queso extra' }, { id: 302, code: 'S1', name: 'salsa' }] } as unknown as ProductResponse),
    );
    await TestBed.configureTestingModule({
      imports: [MenuItemModifierList],
      providers: [
        ...provideComponentTestDeps(),
        { provide: MenuItemModifierService, useValue: service },
        { provide: ProductService, useValue: productService },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(MenuItemModifierList);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('item', item);
    fixture.componentRef.setInput('companyId', 2);
    fixture.componentRef.setInput('menuId', 7);
  });
  it('muestra nombre, precio y límites del modificador', () => {
    const text = render({ menu_item: ['R'] }).textContent ?? '';
    expect(text).toContain('Queso extra');
    expect(text).toContain('2500.00');
    expect(text).toContain('Opcional');
  });
  it('oculta agregar, editar y quitar sin permisos', () => {
    const element = render({ menu_item: ['R'] });
    expect(element.textContent).not.toContain('Agregar modificador');
    expect(element.querySelector('[title="Editar"]')).toBeNull();
    expect(element.querySelector('[title="Quitar"]')).toBeNull();
    expect(productService.getProducts).not.toHaveBeenCalled();
  });
  it('muestra las acciones con permisos C, U y D', () => {
    const element = render({ menu_item_modifier: ['C', 'U', 'D'] });
    expect(element.textContent).toContain('Agregar modificador');
    expect(element.querySelector('[title="Editar"]')).not.toBeNull();
    expect(element.querySelector('[title="Quitar"]')).not.toBeNull();
  });
  it('lista solo modificadores aún no agregados al ítem', () => {
    render({ menu_item_modifier: ['C'] });
    expect(productService.getProducts).toHaveBeenCalledWith(2, 1, 100, '', '', true, true, undefined, 'modifier');
    expect(component.productOptions().map(o => o.value)).toEqual([302]);
  });
  it('invalida máximo menor que mínimo y precio negativo', () => {
    component.newModifier();
    component.form.patchValue({ productId: 302, price: 1, minSelection: 3, maxSelection: 1 });
    expect(component.form.hasError('selectionRange')).toBeTrue();
    component.form.patchValue({ minSelection: 0, maxSelection: 1, price: -1 });
    expect(component.form.controls.price.invalid).toBeTrue();
  });
  it('no envía si el formulario es inválido', () => {
    component.newModifier();
    component.form.patchValue({ productId: 302, price: 1, minSelection: 3, maxSelection: 1 });
    component.onSubmit();
    expect(service.addModifier).not.toHaveBeenCalled();
  });
  it('agrega, cierra el modal y emite changed', () => {
    const emitted = jasmine.createSpy('changed');
    component.changed.subscribe(emitted);
    component.newModifier();
    component.form.patchValue({ productId: 302, price: 0.5, minSelection: 0, maxSelection: 2 });
    component.onSubmit();
    expect(service.addModifier).toHaveBeenCalledWith(2, 7, 12, 21, {
      productId: 302, price: 0.5, minSelection: 0, maxSelection: 2, isActive: true,
    });
    expect(component.showModal()).toBeFalse();
    expect(emitted).toHaveBeenCalled();
  });
  it('edita sin enviar el producto y emite changed', () => {
    const emitted = jasmine.createSpy('changed');
    component.changed.subscribe(emitted);
    component.editModifier(item.modifiers[0]);
    component.form.patchValue({ price: 3000 });
    component.onSubmit();
    expect(service.updateModifier).toHaveBeenCalledWith(2, 7, 12, 21, 4, {
      price: 3000, minSelection: 0, maxSelection: 3, isActive: true,
    });
    expect(emitted).toHaveBeenCalled();
  });
  it('quita el modificador y emite changed', () => {
    const emitted = jasmine.createSpy('changed');
    component.changed.subscribe(emitted);
    component.removeModifier(item.modifiers[0]);
    expect(service.removeModifier).toHaveBeenCalledWith(2, 7, 12, 21, 4);
    expect(emitted).toHaveBeenCalled();
  });
});
