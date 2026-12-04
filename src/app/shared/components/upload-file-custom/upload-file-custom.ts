import { Component, effect, input, output, signal } from '@angular/core';

@Component({
  selector: 'upload-file-custom',
  imports: [],
  templateUrl: './upload-file-custom.html',
  styleUrl: './upload-file-custom.scss'
})
export class UploadFileCustom {
  imageUrl    = input<string | null>(null);
  fallbackUrl = input<string>('/logo.png');
  maxSize     = input<number>(10 * 1024 * 1024);

  fileSelected = output<File>();

  previewUrl   = signal<string | null>(null);
  selectedFile = signal<File | null>(null);

  constructor() {
    effect(() => {
      const url = this.imageUrl();
      if (url && !this.selectedFile()) {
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

  onFileSelected(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.previewUrl.set(URL.createObjectURL(file));

    if (file.size > this.maxSize()) {
      this.compressImage(file).then(compressed => {
        this.selectedFile.set(compressed);
        this.fileSelected.emit(compressed);
      });
    } else {
      this.selectedFile.set(file);
      this.fileSelected.emit(file);
    }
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
