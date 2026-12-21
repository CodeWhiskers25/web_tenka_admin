import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { buildModifierGroup } from '../../../shared/testing/build-modifier-group';
import { buildPermissions } from '../../../shared/testing/build-permissions';
import { provideCatalogPageTesting } from '../../../shared/testing/provide-catalog-page-testing';
import { MODIFIER_GROUP_TEXTS } from '../../constants/modifier-group-texts.constant';
import { CategoryService } from '../../services/category-service';
import { ModifierService } from '../../services/modifier-service';
import { ProductService } from '../../services/product-service';
import { UserService } from '../../services/user-service';
import { ModifierGroupPage } from './modifier-group-page';

describe('ModifierGroupPage', () => {
  const group = buildModifierGroup();
  const httpError = (status: number, msg?: string) =>
    throwError(() => new HttpErrorResponse({ status, error: msg ? [{ msg }] : undefined }));

  let fixture: ComponentFixture<ModifierGroupPage>;
  let component: ModifierGroupPage;
  let service: Record<'getGroups' | 'createGroup' | 'updateGroup' | 'deleteGroup', jasmine.Spy>;

  const element = () => fixture.nativeElement as HTMLElement;

  const setup = (grants: Record<string, string[]>) => {
    service = {
      getGroups: jasmine.createSpy('getGroups').and.returnValue(of([group])),
      createGroup: jasmine.createSpy('createGroup').and.returnValue(of(group)),
      updateGroup: jasmine.createSpy('updateGroup').and.returnValue(of(group)),
      deleteGroup: jasmine.createSpy('deleteGroup').and.returnValue(of({ message: 'ok' })),
    };
    TestBed.configureTestingModule({
      imports: [ModifierGroupPage],
      providers: provideCatalogPageTesting([
        { provide: ModifierService, useValue: service },
        { provide: CategoryService, useValue: {} },
        { provide: ProductService, useValue: {} },
      ]),
    });
    TestBed.inject(UserService).permissions.set(buildPermissions(grants));
    fixture = TestBed.createComponent(ModifierGroupPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  describe('listado', () => {
    beforeEach(() => setup({ modifier_group: ['R'] }));

    it('carga los grupos de la empresa activa y los muestra', () => {
      expect(service.getGroups).toHaveBeenCalledWith(1);
      expect(element().textContent).toContain('Salsas');
      expect(element().textContent).toContain('Picante');
    });

    it('muestra el estado vacío sin grupos', () => {
      service.getGroups.and.returnValue(of([]));
      component.reload();
      fixture.detectChanges();
      expect(element().textContent).toContain(MODIFIER_GROUP_TEXTS.empty);
    });

    it('muestra el error de carga cuando falla el listado', () => {
      service.getGroups.and.callFake(() => httpError(500));
      component.reload();
      fixture.detectChanges();
      expect(element().textContent).toContain(MODIFIER_GROUP_TEXTS.listError);
    });
  });

  describe('crear y editar', () => {
    beforeEach(() => setup({ modifier_group: ['R', 'C', 'U'] }));

    it('crea un grupo, cierra el formulario y recarga el listado', () => {
      component.newGroup();
      fixture.detectChanges();
      expect(element().querySelector('app-modifier-group-form')).not.toBeNull();
      component.saveGroup({ name: 'Nuevo', isActive: true });
      expect(service.createGroup).toHaveBeenCalledWith(1, { name: 'Nuevo', isActive: true });
      expect(component.showForm()).toBeFalse();
      expect(service.getGroups).toHaveBeenCalledTimes(2);
    });

    it('edita el grupo seleccionado', () => {
      component.editGroup(group);
      component.saveGroup({ name: 'Renombrado', isActive: false });
      expect(service.updateGroup).toHaveBeenCalledWith(1, group.id, { name: 'Renombrado', isActive: false });
      expect(component.showForm()).toBeFalse();
    });

    it('mapea 409 al mensaje de nombre duplicado y mantiene el formulario abierto', () => {
      service.createGroup.and.callFake(() => httpError(409));
      component.newGroup();
      component.saveGroup({ name: 'Salsas', isActive: true });
      expect(component.formError()).toBe(MODIFIER_GROUP_TEXTS.duplicateName);
      expect(component.showForm()).toBeTrue();
      expect(component.isSaving()).toBeFalse();
    });

    it('mapea 404 al editar cerrando el formulario, avisando y recargando', () => {
      service.updateGroup.and.callFake(() => httpError(404, 'El grupo no existe'));
      component.editGroup(group);
      component.saveGroup({ name: 'X', isActive: true });
      expect(component.showForm()).toBeFalse();
      expect(component.pageError()).toBe('El grupo no existe');
      expect(service.getGroups).toHaveBeenCalledTimes(2);
    });
  });

  describe('eliminar', () => {
    beforeEach(() => setup({ modifier_group: ['R', 'D'] }));

    it('pide confirmación antes de eliminar', () => {
      component.askDelete(group);
      fixture.detectChanges();
      expect(element().querySelector('modal-custom')).not.toBeNull();
      expect(service.deleteGroup).not.toHaveBeenCalled();
    });

    it('cancelar no elimina el grupo', () => {
      component.askDelete(group);
      component.cancelDelete();
      expect(component.groupToDelete()).toBeNull();
      expect(service.deleteGroup).not.toHaveBeenCalled();
    });

    it('confirmar elimina el grupo y recarga el listado', () => {
      component.askDelete(group);
      component.confirmDelete();
      expect(service.deleteGroup).toHaveBeenCalledWith(1, group.id);
      expect(component.groupToDelete()).toBeNull();
      expect(service.getGroups).toHaveBeenCalledTimes(2);
    });

    it('mapea 404 al eliminar mostrando el error y recargando', () => {
      service.deleteGroup.and.callFake(() => httpError(404, 'No existe'));
      component.askDelete(group);
      component.confirmDelete();
      expect(component.pageError()).toBe('No existe');
      expect(component.groupToDelete()).toBeNull();
      expect(service.getGroups).toHaveBeenCalledTimes(2);
    });
  });

  describe('visibilidad por permiso de modifier_group', () => {
    it('oculta crear, editar y eliminar con solo lectura', () => {
      setup({ modifier_group: ['R'] });
      expect(element().textContent).not.toContain(MODIFIER_GROUP_TEXTS.newGroup);
      expect(element().querySelector('.icon-edit')).toBeNull();
      expect(element().querySelector('.icon-trash')).toBeNull();
    });

    it('muestra crear, editar y eliminar con permisos C, U y D', () => {
      setup({ modifier_group: ['R', 'C', 'U', 'D'] });
      expect(element().textContent).toContain(MODIFIER_GROUP_TEXTS.newGroup);
      expect(element().querySelector('.icon-edit')).not.toBeNull();
      expect(element().querySelector('.icon-trash')).not.toBeNull();
    });
  });
});
