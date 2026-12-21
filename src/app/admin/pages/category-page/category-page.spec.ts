import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';

import { CategoryPage } from './category-page';
import { provideCatalogPageTesting } from '../../../shared/testing/provide-catalog-page-testing';
import { buildPermissions } from '../../../shared/testing/build-permissions';
import { CategoryService } from '../../services/category-service';
import { UserService } from '../../services/user-service';
import { BranchCountService } from '../../services/branch-count-service';
import { MainService } from '../../../shared/services/main-service';
import { Category } from '../../interfaces/category.interface';

const categories = [
  { id: 1, name: 'Original', description: '', isActive: true, clonedFromId: null },
  { id: 2, name: 'Copia', description: '', isActive: true, clonedFromId: 7 },
] as Category[];

describe('CategoryPage', () => {
  let component: CategoryPage;
  let fixture: ComponentFixture<CategoryPage>;

  const render = (grants: Record<string, string[]>, branchCount: number) => {
    TestBed.inject(UserService).permissions.set(buildPermissions(grants));
    TestBed.inject(BranchCountService).branchCount.set(branchCount);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CategoryPage],
      providers: provideCatalogPageTesting([
        {
          provide: CategoryService,
          useValue: { getCategories: () => of({ categories, total: categories.length }) },
        },
      ]),
    }).compileComponents();

    fixture = TestBed.createComponent(CategoryPage);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('no renderiza crear ni editar sin permisos C ni U', () => {
    const element = render({ category: ['R'] }, 1);
    expect(element.textContent).not.toContain('Nueva Categoría');
    expect(element.querySelector('.icon-edit')).toBeNull();
  });

  it('renderiza crear y editar con permisos C y U', () => {
    const element = render({ category: ['C', 'U'] }, 1);
    expect(element.textContent).toContain('Nueva Categoría');
    expect(element.querySelector('.icon-edit')).not.toBeNull();
  });

  it('renderiza Enviar a sucursal con category_clone C y al menos una sucursal', () => {
    const element = render({ category_clone: ['C'] }, 1);
    expect(element.textContent).toContain('Enviar a sucursal');
  });

  it('no renderiza Enviar a sucursal sin sucursales', () => {
    const element = render({ category_clone: ['C'] }, 0);
    expect(element.textContent).not.toContain('Enviar a sucursal');
  });

  it('no renderiza Enviar a sucursal con solo permisos de category', () => {
    const element = render({ category: ['C', 'U'] }, 2);
    expect(element.textContent).not.toContain('Enviar a sucursal');
  });

  it('renderiza Clonado solo en filas con clonedFromId', () => {
    const element = render({ category: ['R'] }, 0);
    expect(element.textContent?.match(/Clonado/g)?.length).toBe(1);
  });
});

describe('CategoryPage con categoría de sistema', () => {
  const systemMessage = 'La categoría de sistema no se puede modificar';
  const systemCategory = { id: 9, name: 'Modificadores', description: '', isActive: true, isSystem: true, clonedFromId: null } as Category;
  const conflict = () => throwError(() => new HttpErrorResponse({ status: 409, error: [{ msg: systemMessage }] }));
  let fixture: ComponentFixture<CategoryPage>;
  let categoryService: { getCategories: jasmine.Spy; updateCategory: jasmine.Spy; deleteCategory: jasmine.Spy };
  let mainService: MainService;

  beforeEach(async () => {
    categoryService = {
      getCategories: jasmine.createSpy('getCategories').and.returnValue(of({ categories: [systemCategory], total: 1 })),
      updateCategory: jasmine.createSpy('updateCategory').and.callFake(conflict),
      deleteCategory: jasmine.createSpy('deleteCategory').and.callFake(conflict),
    };
    await TestBed.configureTestingModule({
      imports: [CategoryPage],
      providers: provideCatalogPageTesting([{ provide: CategoryService, useValue: categoryService }]),
    }).compileComponents();
    TestBed.inject(UserService).permissions.set(buildPermissions({ category: ['R', 'U'] }));
    mainService = TestBed.inject(MainService);
    spyOn(mainService, 'errorModal');
    fixture = TestBed.createComponent(CategoryPage);
    fixture.detectChanges();
  });

  const element = () => fixture.nativeElement as HTMLElement;

  it('muestra la insignia Sistema junto al nombre', () => {
    expect(element().textContent).toContain('Modificadores');
    expect(element().textContent).toContain('Sistema');
  });

  it('no ejecuta renombrar, desactivar ni eliminar al pulsar las acciones deshabilitadas', () => {
    ['.icon-edit', '.icon-toggle-active', '.icon-trash'].forEach((selector) => {
      element().querySelector<HTMLElement>(selector)!.closest('button')!.click();
    });
    fixture.detectChanges();
    expect(fixture.componentInstance.showModal()).toBeFalse();
    expect(categoryService.updateCategory).not.toHaveBeenCalled();
    expect(categoryService.deleteCategory).not.toHaveBeenCalled();
  });

  it('muestra el mensaje del 409 al desactivar', () => {
    fixture.componentInstance.toggleActive(systemCategory);
    expect(mainService.errorModal).toHaveBeenCalledWith(systemMessage);
  });

  it('muestra el mensaje del 409 al eliminar', () => {
    fixture.componentInstance.deleteCategory(systemCategory);
    expect(mainService.errorModal).toHaveBeenCalledWith(systemMessage);
  });
});
