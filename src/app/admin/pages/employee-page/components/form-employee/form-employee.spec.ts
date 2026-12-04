import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { FormEmployee } from './form-employee';
import { environment } from '../../../../../../environments/environment';
import { MainService } from '../../../../../shared/services/main-service';
import { Role } from '../../../../interfaces/role.interface';
import { FormUtils } from '../../../../../shared/utils/form-utils';
import { UserDocumentView } from '../../../../interfaces/user-document-view.interface';

const DOCUMENT = '12345678';
const documentUrl = (documentType?: string) => {
  const base = `${environment.baseUrl}/user/document/${DOCUMENT}`;
  return documentType ? `${base}?documentType=${documentType}` : base;
};

const foundUser: UserDocumentView = {
  id: 55,
  documentType: 'CC',
  documentNumber: DOCUMENT,
  firstName: 'Juan',
  middleName: 'Carlos',
  lastName: 'Pérez',
  secondLastName: 'Gómez',
};

function configure(): {
  fixture: ComponentFixture<FormEmployee>;
  component: FormEmployee;
  httpMock: HttpTestingController;
  mainService: MainService;
} {
  TestBed.configureTestingModule({
    imports: [FormEmployee],
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      provideRouter([]),
    ],
  });

  const fixture = TestBed.createComponent(FormEmployee);
  const component = fixture.componentInstance;
  const httpMock = TestBed.inject(HttpTestingController);
  const mainService = TestBed.inject(MainService);

  fixture.componentRef.setInput('companyId', 1);
  fixture.componentRef.setInput('roles', [{ id: 3 } as Role, { id: 4 } as Role]);
  fixture.detectChanges();

  return { fixture, component, httpMock, mainService };
}

describe('FormEmployee — estado inicial de los campos personales', () => {
  let component: FormEmployee;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    ({ component, httpMock } = configure());
  });

  afterEach(() => httpMock.verify());

  it('firstName, middleName, lastName y secondLastName inician deshabilitados', () => {
    expect(component.getControl('firstName').disabled).toBeTrue();
    expect(component.getControl('middleName').disabled).toBeTrue();
    expect(component.getControl('lastName').disabled).toBeTrue();
    expect(component.getControl('secondLastName').disabled).toBeTrue();
  });

  it('el envío está deshabilitado mientras no se haya verificado el documento', () => {
    expect(component.isSubmitDisabled()).toBeTrue();
    expect(component.documentChecked()).toBeFalse();
  });
});

describe('FormEmployee — búsqueda por documento', () => {
  let component: FormEmployee;
  let httpMock: HttpTestingController;
  let mainService: MainService;

  beforeEach(() => {
    ({ component, httpMock, mainService } = configure());
  });

  afterEach(() => httpMock.verify());

  function typeDocument(): void {
    component.getControl('documentType').setValue('CC');
    component.getControl('document').setValue(DOCUMENT);
  }

  it('usuario existente (200): rellena los campos personales y los mantiene deshabilitados', fakeAsync(() => {
    typeDocument();
    tick(400);

    const req = httpMock.expectOne(documentUrl('CC'));
    expect(req.request.headers.has('X-Skip-Error-Interceptor')).toBeFalse();
    req.flush(foundUser);

    expect(component.isExistingUser()).toBeTrue();
    expect(component.documentChecked()).toBeTrue();
    expect(component.getControl('firstName').value).toBe('Juan');
    expect(component.getControl('middleName').value).toBe('Carlos');
    expect(component.getControl('lastName').value).toBe('Pérez');
    expect(component.getControl('secondLastName').value).toBe('Gómez');
    expect(component.getControl('firstName').disabled).toBeTrue();
    expect(component.getControl('lastName').disabled).toBeTrue();
    expect(component.arePersonalFieldsEditable()).toBeFalse();
  }));

  it('usuario inexistente (404): habilita los campos personales y los deja vacíos', fakeAsync(() => {
    typeDocument();
    tick(400);

    const req = httpMock.expectOne(documentUrl('CC'));
    req.flush({ msg: 'El usuario no existe' }, { status: 404, statusText: 'Not Found' });

    expect(component.isExistingUser()).toBeFalse();
    expect(component.documentChecked()).toBeTrue();
    expect(component.getControl('firstName').enabled).toBeTrue();
    expect(component.getControl('lastName').enabled).toBeTrue();
    expect(component.getControl('firstName').value).toBe('');
    expect(component.arePersonalFieldsEditable()).toBeTrue();
  }));

  it('un 404 no dispara errorModal (se maneja como "usuario nuevo")', fakeAsync(() => {
    const modalErrorSpy = spyOn(mainService, 'errorModal').and.callThrough();
    typeDocument();
    tick(400);

    httpMock
      .expectOne(documentUrl('CC'))
      .flush({ msg: 'El usuario no existe' }, { status: 404, statusText: 'Not Found' });

    expect(modalErrorSpy).not.toHaveBeenCalled();
  }));
});

describe('FormEmployee — creación', () => {
  let fixture: ComponentFixture<FormEmployee>;
  let component: FormEmployee;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    ({ fixture, component, httpMock } = configure());
  });

  afterEach(() => httpMock.verify());

  const createUrl = `${environment.baseUrl}/employee/1/full`;

  function fillCredentials(): void {
    component.getControl('userName').setValue('jdoe');
    component.getControl('password').setValue('password123');
    component.onRolesChange([3, 4]);
  }

  function searchExistingUser(): void {
    component.getControl('documentType').setValue('CC');
    component.getControl('document').setValue(DOCUMENT);
    tick(400);
    httpMock.expectOne(documentUrl('CC')).flush(foundUser);
  }

  function searchNewUser(): void {
    component.getControl('documentType').setValue('CC');
    component.getControl('document').setValue(DOCUMENT);
    tick(400);
    httpMock
      .expectOne(documentUrl('CC'))
      .flush({ msg: 'El usuario no existe' }, { status: 404, statusText: 'Not Found' });
  }

  it('usuario existente: el submit envía a /full con los datos del usuario encontrado', fakeAsync(() => {
    searchExistingUser();
    fillCredentials();

    const savedSpy = jasmine.createSpy('saved');
    component.saved.subscribe(savedSpy);

    component.onSubmit();

    const req = httpMock.expectOne(createUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      userName: 'jdoe',
      password: 'password123',
      roleIds: [3, 4],
      document: DOCUMENT,
      documentType: 'CC',
      firstName: 'Juan',
      middleName: 'Carlos',
      lastName: 'Pérez',
      secondLastName: 'Gómez',
    });

    req.flush({ msg: 'ok', employeeAuthId: 10, userId: 55 });

    expect(savedSpy).toHaveBeenCalledTimes(1);
    expect(component.isCreating()).toBeFalse();
  }));

  it('usuario nuevo: el submit envía a /full con los datos capturados', fakeAsync(() => {
    searchNewUser();

    component.getControl('firstName').setValue('Ana');
    component.getControl('middleName').setValue('María');
    component.getControl('lastName').setValue('López');
    component.getControl('secondLastName').setValue('Ruiz');
    fillCredentials();

    const savedSpy = jasmine.createSpy('saved');
    component.saved.subscribe(savedSpy);

    component.onSubmit();

    const req = httpMock.expectOne(createUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      userName: 'jdoe',
      password: 'password123',
      roleIds: [3, 4],
      document: DOCUMENT,
      documentType: 'CC',
      firstName: 'Ana',
      middleName: 'María',
      lastName: 'López',
      secondLastName: 'Ruiz',
    });
    req.flush({ msg: 'ok', employeeAuthId: 11, userId: 99 });

    expect(savedSpy).toHaveBeenCalledTimes(1);
    expect(component.isCreating()).toBeFalse();
  }));

  it('el segundo nombre y segundo apellido no son obligatorios y se omiten si van vacíos', fakeAsync(() => {
    searchNewUser();

    component.getControl('firstName').setValue('Ana');
    component.getControl('lastName').setValue('López');
    fillCredentials();
    fixture.detectChanges();

    expect(component.getControl('middleName').valid).toBeTrue();
    expect(component.getControl('secondLastName').valid).toBeTrue();
    expect(component.isSubmitDisabled()).toBeFalse();

    component.onSubmit();
    const req = httpMock.expectOne(createUrl);
    expect('middleName' in req.request.body).toBeFalse();
    expect('secondLastName' in req.request.body).toBeFalse();
    req.flush({ msg: 'ok', employeeAuthId: 12, userId: 100 });
  }));

  it('error de creación: no emite saved, libera isCreating y el form sigue disponible', fakeAsync(() => {
    searchExistingUser();
    fillCredentials();

    const savedSpy = jasmine.createSpy('saved');
    component.saved.subscribe(savedSpy);

    component.onSubmit();

    httpMock
      .expectOne(createUrl)
      .flush({ msg: 'El nombre de usuario ya está en uso' }, { status: 409, statusText: 'Conflict' });

    expect(savedSpy).not.toHaveBeenCalled();
    expect(component.isCreating()).toBeFalse();
    expect(component.getControl('userName').value).toBe('jdoe');
  }));

  it('mensaje de validación en español para un campo de credencial vacío', () => {
    const control = component.getControl('userName');
    control.setValue('');
    control.markAsTouched();

    expect(control.invalid).toBeTrue();
    expect(FormUtils.getTextError(control.errors!)).toBe('Este campo es requerido');
  });
});

describe('FormEmployee — smoke estructural', () => {
  let host: HTMLElement;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    const configured = configure();
    host = configured.fixture.nativeElement;
    httpMock = configured.httpMock;
  });

  afterEach(() => httpMock.verify());

  it('usa input-custom/select-custom y no elementos nativos de formulario en su plantilla', () => {
    expect(host.querySelectorAll('input-custom').length).toBeGreaterThan(0);
    expect(host.querySelector('select-custom')).not.toBeNull();
    expect(hasNativeOutsideCustom(host, 'input')).toBeFalse();
    expect(hasNativeOutsideCustom(host, 'textarea')).toBeFalse();
    expect(hasNativeOutsideCustom(host, 'select')).toBeFalse();
  });

  it('usa button-custom para las acciones, sin button ni a nativos', () => {
    expect(host.querySelectorAll('button-custom').length).toBeGreaterThan(0);
    expect(hasNativeOutsideCustom(host, 'button')).toBeFalse();
    expect(hasNativeOutsideCustom(host, 'a')).toBeFalse();
  });
});

function hasNativeOutsideCustom(host: HTMLElement, tag: string): boolean {
  const elements = Array.from(host.querySelectorAll(tag));
  return elements.some((el) => {
    let parent = el.parentElement;
    while (parent && parent !== host) {
      if (parent.tagName.toLowerCase().endsWith('-custom')) return false;
      parent = parent.parentElement;
    }
    return true;
  });
}
