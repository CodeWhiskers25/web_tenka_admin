import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';
import { CompanyService } from '../../../admin/services/company-service';
import { MainService } from '../../services/main-service';
import { buildFileRoute } from '../../utils/build-file-route.util';
import { flushCatalogListRequests } from './flush-catalog-list-requests';
import { grantFilePermissions } from './grant-file-permissions';
import { ImagePageSurface } from './image-page-surface.interface';
import { ImagePageTestConfig } from './image-page-test-config.interface';
import { provideImagePageTesting } from './provide-image-page-testing';

const EXISTING_IMAGE = 'https://cdn.test/existing.png';
const REPLACED_IMAGE = 'https://cdn.test/replaced.png';
const NOT_FOUND_MESSAGE = 'Imagen no encontrada';
const UNSUPPORTED_MESSAGE = 'Formato de imagen no soportado';

export const describeImagePageBehavior = <T extends ImagePageSurface>(
  config: ImagePageTestConfig<T>,
): void => {
  describe(`${config.resourceType} page image`, () => {
    const selectedFile = new File(['content'], 'new.png', { type: 'image/png' });
    let fixture: ComponentFixture<T>;
    let page: T;
    let httpMock: HttpTestingController;
    let modalError: jasmine.Spy;
    let logoUrl: string;

    const expectLogoRequest = (method: string) =>
      httpMock.expectOne((req) => req.method === method && req.url === logoUrl);

    const openEditorWithImage = () => {
      config.edit(page);
      expectLogoRequest('GET').flush({ url: EXISTING_IMAGE });
    };

    const submitWithSelectedFile = () => {
      page.onFileSelected(selectedFile);
      page.onSubmit();
      httpMock.expectOne((req) => req.method === 'PUT').flush({});
      flushCatalogListRequests(httpMock);
    };

    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [config.pageClass],
        providers: provideImagePageTesting(),
      }).compileComponents();
      httpMock = TestBed.inject(HttpTestingController);
      modalError = spyOn(TestBed.inject(MainService), 'modalError');
      fixture = TestBed.createComponent(config.pageClass);
      page = fixture.componentInstance;
      fixture.detectChanges();
      flushCatalogListRequests(httpMock);
      const companyId = TestBed.inject(CompanyService).activeCompany()!.id;
      logoUrl = buildFileRoute(environment.baseUrl, companyId, config.resourceType, config.entity.id);
      grantFilePermissions(config.resourceType, ['C', 'U', 'R', 'D']);
    });

    afterEach(() => httpMock.verify());

    it('muestra la imagen devuelta al editar un recurso existente', () => {
      openEditorWithImage();
      expect(page.imageUrl()).toBe(EXISTING_IMAGE);
      expect(page.showModal()).toBeTrue();
    });

    it('muestra el respaldo sin modal ni solicitudes extra cuando la consulta responde 404', () => {
      config.edit(page);
      expectLogoRequest('GET').flush(
        { msg: NOT_FOUND_MESSAGE },
        { status: 404, statusText: 'Not Found' },
      );
      expect(page.imageUrl()).toBeNull();
      expect(modalError).not.toHaveBeenCalled();
      httpMock.expectNone(() => true);
    });

    it('elimina la imagen y muestra el respaldo cuando el borrado responde 204', () => {
      openEditorWithImage();
      page.onDeleteImage();
      expectLogoRequest('DELETE').flush(null, { status: 204, statusText: 'No Content' });
      expect(page.imageUrl()).toBeNull();
      expect(modalError).not.toHaveBeenCalled();
    });

    it('muestra el respaldo y el mensaje del servidor cuando el borrado responde 404', () => {
      openEditorWithImage();
      page.onDeleteImage();
      expectLogoRequest('DELETE').flush(
        { msg: NOT_FOUND_MESSAGE },
        { status: 404, statusText: 'Not Found' },
      );
      expect(page.imageUrl()).toBeNull();
      expect(modalError).toHaveBeenCalledWith(jasmine.objectContaining({ errorMsg: NOT_FOUND_MESSAGE }));
    });

    it('reemplaza la imagen mostrada por la URL devuelta tras subir', () => {
      openEditorWithImage();
      const setImageUrl = spyOn(page.imageUrl, 'set').and.callThrough();
      submitWithSelectedFile();
      expectLogoRequest('POST').flush({ url: REPLACED_IMAGE }, { status: 201, statusText: 'Created' });
      expect(setImageUrl).toHaveBeenCalledWith(REPLACED_IMAGE);
    });

    it('no solicita la imagen sin permiso R', () => {
      grantFilePermissions(config.resourceType, ['C', 'U', 'D']);
      config.edit(page);
      httpMock.expectNone(logoUrl);
      expect(page.imageUrl()).toBeNull();
    });

    it('conserva imagen y archivo seleccionado cuando la subida falla', () => {
      openEditorWithImage();
      submitWithSelectedFile();
      expectLogoRequest('POST').flush(
        { msg: UNSUPPORTED_MESSAGE },
        { status: 415, statusText: 'Unsupported Media Type' },
      );
      expect(page.imageUrl()).toBe(EXISTING_IMAGE);
      expect(page.selectedFile()).toBe(selectedFile);
      expect(page.showModal()).toBeTrue();
    });
  });
};
