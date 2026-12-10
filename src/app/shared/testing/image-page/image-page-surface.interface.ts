import { Signal, WritableSignal } from '@angular/core';
export interface ImagePageSurface {
  imageUrl: WritableSignal<string | null>;
  selectedFile: WritableSignal<File | null>;
  showModal: Signal<boolean>;
  onSubmit(): void;
  onFileSelected(file: File): void;
  onDeleteImage(): void;
}
