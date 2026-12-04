import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { ProductPage } from './product-page';
import { provideCatalogPageTesting } from '../../../shared/testing/provide-catalog-page-testing';
import { buildPermissions } from '../../../shared/testing/build-permissions';
import { ProductService } from '../../services/product-service';
import { UserService } from '../../services/user-service';
import { BranchCountService } from '../../services/branch-count-service';
import { Product } from '../../interfaces/product.interface';

const products = [
  { id: 1, code: 'P1', name: 'Original', description: '', unitMeasure: 'kg', isActive: true, category: { id: 3, name: 'Bebidas' }, clonedFromId: null, components: [] },
  { id: 2, code: 'P2', name: 'Copia', description: '', unitMeasure: 'kg', isActive: true, category: null, clonedFromId: 9, components: [] },
] as unknown as Product[];

describe('ProductPage', () => {
  let component: ProductPage;
  let fixture: ComponentFixture<ProductPage>;

  const render = (grants: Record<string, string[]>, branchCount: number) => {
    TestBed.inject(UserService).permissions.set(buildPermissions(grants));
    TestBed.inject(BranchCountService).branchCount.set(branchCount);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductPage],
      providers: provideCatalogPageTesting([
        {
          provide: ProductService,
          useValue: {
            getProducts: () => of({ products, total: products.length, hasNextPage: false }),
          },
        },
      ]),
    }).compileComponents();

    fixture = TestBed.createComponent(ProductPage);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('no renderiza crear ni editar sin permisos C ni U', () => {
    const element = render({ product: ['R'] }, 1);
    expect(element.textContent).not.toContain('Nuevo Producto');
    expect(element.querySelector('.icon-edit')).toBeNull();
  });

  it('renderiza crear y editar con permisos C y U', () => {
    const element = render({ product: ['C', 'U'] }, 1);
    expect(element.textContent).toContain('Nuevo Producto');
    expect(element.querySelector('.icon-edit')).not.toBeNull();
  });

  it('renderiza Enviar a sucursal con product_clone C y al menos una sucursal', () => {
    const element = render({ product_clone: ['C'] }, 1);
    expect(element.textContent).toContain('Enviar a sucursal');
  });

  it('no renderiza Enviar a sucursal sin sucursales', () => {
    const element = render({ product_clone: ['C'] }, 0);
    expect(element.textContent).not.toContain('Enviar a sucursal');
  });

  it('no renderiza Enviar a sucursal con solo permisos de product', () => {
    const element = render({ product: ['C', 'U'] }, 2);
    expect(element.textContent).not.toContain('Enviar a sucursal');
  });

  it('renderiza Clonado solo en filas con clonedFromId', () => {
    const element = render({ product: ['R'] }, 0);
    expect(element.textContent?.match(/Clonado/g)?.length).toBe(1);
  });
});
