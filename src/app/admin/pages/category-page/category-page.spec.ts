import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { CategoryPage } from './category-page';
import { provideCatalogPageTesting } from '../../../shared/testing/provide-catalog-page-testing';
import { buildPermissions } from '../../../shared/testing/build-permissions';
import { CategoryService } from '../../services/category-service';
import { UserService } from '../../services/user-service';
import { BranchCountService } from '../../services/branch-count-service';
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
