import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ItemMenu } from './item-menu';
import { provideComponentTestDeps } from '../../../../../shared/testing/provide-component-test-deps';

describe('ItemMenu', () => {
  let component: ItemMenu;
  let fixture: ComponentFixture<ItemMenu>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ItemMenu],
      providers: provideComponentTestDeps()
    })
    .compileComponents();

    fixture = TestBed.createComponent(ItemMenu);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('menuI', { id: 'menu', title: 'Menú', menus: [] });
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
