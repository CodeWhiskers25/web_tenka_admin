import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MAX_IMAGE_BYTES } from '../../constants/max-image-bytes.constant';
import { UNSUPPORTED_IMAGE_FORMAT_MESSAGE } from '../../constants/unsupported-image-format-message.constant';
import { MainService } from '../../services/main-service';
import { UploadFileCustom } from './upload-file-custom';

const createPngFile = async (name: string, width = 200, height = 200): Promise<File> => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#336699';
  context.fillRect(0, 0, width, height);
  const blob = await new Promise<Blob>(resolve => canvas.toBlob(result => resolve(result!), 'image/png'));
  return new File([blob], name, { type: 'image/png' });
};

const selectFile = (fixture: ComponentFixture<UploadFileCustom>, file: File) => {
  const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="file"]');
  const transfer = new DataTransfer();
  transfer.items.add(file);
  input.files = transfer.files;
  input.dispatchEvent(new Event('change'));
};

const nextEmission = <T>(subscribe: (callback: (value: T) => void) => void): Promise<T> =>
  new Promise(resolve => subscribe(resolve));

describe('UploadFileCustom', () => {
  let component: UploadFileCustom;
  let fixture: ComponentFixture<UploadFileCustom>;
  let mainService: MainService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UploadFileCustom],
      providers: [provideRouter([])]
    }).compileComponents();

    mainService = TestBed.inject(MainService);
    fixture = TestBed.createComponent(UploadFileCustom);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('usa MAX_IMAGE_BYTES como maxSize por defecto', () => {
    expect(component.maxSize()).toBe(MAX_IMAGE_BYTES);
    expect(MAX_IMAGE_BYTES).toBe(5 * 1024 * 1024);
  });

  it('rechaza un tipo no soportado sin vista previa ni emisión', () => {
    const errorModal = spyOn(mainService, 'errorModal');
    const emitted: File[] = [];
    component.fileSelected.subscribe(file => emitted.push(file));

    selectFile(fixture, new File(['x'], 'doc.gif', { type: 'image/gif' }));

    expect(errorModal).toHaveBeenCalledOnceWith(UNSUPPORTED_IMAGE_FORMAT_MESSAGE);
    expect(UNSUPPORTED_IMAGE_FORMAT_MESSAGE).toBe('Formato de imagen no soportado');
    expect(component.previewUrl()).toBeNull();
    expect(component.selectedFile()).toBeNull();
    expect(emitted.length).toBe(0);
  });

  it('muestra vista previa local y emite el archivo válido sin comprimir', async () => {
    const errorModal = spyOn(mainService, 'errorModal');
    const file = await createPngFile('logo.png');
    const emission = nextEmission<File>(callback => component.fileSelected.subscribe(callback));

    selectFile(fixture, file);
    const emitted = await emission;

    expect(errorModal).not.toHaveBeenCalled();
    expect(component.previewUrl()).toMatch(/^blob:/);
    expect(emitted).toBe(file);
    expect(component.selectedFile()).toBe(file);
  });

  it('comprime a JPEG cuando el archivo supera maxSize', async () => {
    fixture.componentRef.setInput('maxSize', 10);
    const file = await createPngFile('grande.png', 1600, 1600);
    const emission = nextEmission<File>(callback => component.fileSelected.subscribe(callback));

    selectFile(fixture, file);
    const emitted = await emission;

    expect(file.size).toBeGreaterThan(10);
    expect(emitted).not.toBe(file);
    expect(emitted.type).toBe('image/jpeg');
    expect(emitted.name).toBe('grande.png');
  });

  it('oculta el selector cuando canUpload es false', () => {
    fixture.componentRef.setInput('canUpload', false);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('input[type="file"]')).toBeNull();
  });

  it('oculta el botón Eliminar cuando canDelete es false', () => {
    fixture.componentRef.setInput('canDelete', false);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });

  it('emite deleteRequested al pulsar Eliminar', () => {
    fixture.componentRef.setInput('canDelete', true);
    fixture.detectChanges();
    let emissions = 0;
    component.deleteRequested.subscribe(() => emissions++);

    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(button.textContent).toContain('Eliminar');
    button.click();

    expect(emissions).toBe(1);
  });
});
