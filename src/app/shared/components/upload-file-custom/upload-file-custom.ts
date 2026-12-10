import { Component, effect, inject, input, output, signal } from '@angular/core';
import { MAX_IMAGE_BYTES } from '../../constants/max-image-bytes.constant';
import { SUPPORTED_IMAGE_TYPES } from '../../constants/supported-image-types.constant';
import { UNSUPPORTED_IMAGE_FORMAT_MESSAGE } from '../../constants/unsupported-image-format-message.constant';
import { MainService } from '../../services/main-service';
import { isSupportedImageType } from '../../utils/is-supported-image-type.util';

@Component({
  selector: 'upload-file-custom',
  imports: [],
  templateUrl: './upload-file-custom.html',
  styleUrl: './upload-file-custom.scss'
})
export class UploadFileCustom {
  private mainService = inject(MainService);

  imageUrl    = input<string | null>(null);
  fallbackUrl = input<string>('/logo.png');
  maxSize     = input<number>(MAX_IMAGE_BYTES);
  canUpload   = input<boolean>(true);
  canDelete   = input<boolean>(false);

  fileSelected    = output<File>();
  deleteRequested = output<void>();

  readonly acceptedTypes = SUPPORTED_IMAGE_TYPES.join(',');

  previewUrl   = signal<string | null>(null);
  selectedFile = signal<File | null>(null);

  constructor() {
    effect(() => {
      const url = this.imageUrl();
      if (!this.selectedFile()) {
        this.previewUrl.set(url);
      }
    });
  }

  get displayUrl(): string {
    return this.previewUrl() ?? this.fallbackUrl();
  }

  onFallback() {
    this.previewUrl.set(this.fallbackUrl());
  }

  onDeleteClick() {
    this.deleteRequested.emit();
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (!isSupportedImageType(file.type)) {
      input.value = '';
      this.mainService.errorModal(UNSUPPORTED_IMAGE_FORMAT_MESSAGE);
      return;
    }

    this.previewUrl.set(URL.createObjectURL(file));

    if (file.size > this.maxSize()) {
      this.compressImage(file).then(compressed => this.acceptFile(compressed));
    } else {
      this.acceptFile(file);
    }
  }

  private acceptFile(file: File) {
    this.selectedFile.set(file);
    this.fileSelected.emit(file);
  }

  private compressImage(file: File, maxWidth = 800, quality = 0.7): Promise<File> {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale  = Math.min(1, maxWidth / img.width);
        canvas.width  = img.width  * scale;
        canvas.height = img.height * scale;
        canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          blob => resolve(new File([blob!], file.name, { type: 'image/jpeg' })),
          'image/jpeg',
          quality
        );
      };
    });
  }
}
