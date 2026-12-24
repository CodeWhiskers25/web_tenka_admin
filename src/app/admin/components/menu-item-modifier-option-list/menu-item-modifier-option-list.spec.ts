import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { MenuItemModifierOptionList } from './menu-item-modifier-option-list';
import { provideComponentTestDeps } from '../../../shared/testing/provide-component-test-deps';
import { buildPermissions } from '../../../shared/testing/build-permissions';
import { MenuItemModifierGroupService } from '../../services/menu-item-modifier-group-service';
import { UserService } from '../../services/user-service';
import { MenuItem } from '../../interfaces/menu-item.interface';
import { MenuItemModifierGroup } from '../../interfaces/menu-item-modifier-group.interface';

const group: MenuItemModifierGroup = {
  id: 3,
  name: 'Adiciones',
  minSelection: 0,
  maxSelection: 3,
  isRequired: false,
  isActive: true,
  options: [{ id: 8, productId: 310, productName: 'Tocineta', price: 5000, isActive: true }],
};

const item: MenuItem = {
  id: 21,
  menuCategoryId: 12,
  productId: 200,
  price: 18000,
  isActive: true,
  modifierGroups: [group],
};

describe('MenuItemModifierOptionList', () => {
  let fixture: ComponentFixture<MenuItemModifierOptionList>;
  let component: MenuItemModifierOptionList;
  let service: jasmine.SpyObj<MenuItemModifierGroupService>;

  beforeEach(async () => {
    service = jasmine.createSpyObj('MenuItemModifierGroupService', ['addOption', 'updateOption', 'removeOption']);
    service.addOption.and.returnValue(of({}));
    service.updateOption.and.returnValue(of({}));
    service.removeOption.and.returnValue(of({}));

    await TestBed.configureTestingModule({
      imports: [MenuItemModifierOptionList],
      providers: [...provideComponentTestDeps(), { provide: MenuItemModifierGroupService, useValue: service }],
    }).compileComponents();

    TestBed.inject(UserService).permissions.set(buildPermissions({ menu_item_modifier: ['C', 'U', 'D'] }));
    fixture = TestBed.createComponent(MenuItemModifierOptionList);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('item', item);
    fixture.componentRef.setInput('group', group);
    fixture.componentRef.setInput('companyId', 2);
    fixture.componentRef.setInput('menuId', 7);
    fixture.componentRef.setInput('products', [{ id: 310, label: 'T1 - Tocineta' }, { id: 311, label: 'M1 - Maíz' }]);
    fixture.detectChanges();
  });

  it('ofrece solo productos que no están en el grupo', () => {
    expect(component.productOptions().map(o => o.value)).toEqual([311]);
  });

  it('invalida precio negativo', () => {
    component.newOption();
    component.form.patchValue({ productId: 311, price: -1 });
    expect(component.form.controls.price.invalid).toBeTrue();
  });

  it('no envía si el formulario es inválido', () => {
    component.newOption();
    component.onSubmit();
    expect(service.addOption).not.toHaveBeenCalled();
  });

  it('agrega la opción, cierra el modal y emite changed', () => {
    const emitted = jasmine.createSpy('changed');
    component.changed.subscribe(emitted);
    component.newOption();
    component.form.patchValue({ productId: 311, price: 10000 });
    component.onSubmit();
    expect(service.addOption).toHaveBeenCalledWith(2, 7, 12, 21, 3, { productId: 311, price: 10000, isActive: true });
    expect(component.showModal()).toBeFalse();
    expect(emitted).toHaveBeenCalled();
  });

  it('edita solo precio y estado', () => {
    const emitted = jasmine.createSpy('changed');
    component.changed.subscribe(emitted);
    component.editOption(group.options[0]);
    component.form.patchValue({ price: 6000 });
    component.onSubmit();
    expect(service.updateOption).toHaveBeenCalledWith(2, 7, 12, 21, 3, 8, { price: 6000, isActive: true });
    expect(emitted).toHaveBeenCalled();
  });

  it('quita la opción y emite changed', () => {
    const emitted = jasmine.createSpy('changed');
    component.changed.subscribe(emitted);
    component.removeOption(group.options[0]);
    expect(service.removeOption).toHaveBeenCalledWith(2, 7, 12, 21, 3, 8);
    expect(emitted).toHaveBeenCalled();
  });
});
