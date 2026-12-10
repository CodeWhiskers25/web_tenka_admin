import { Type } from '@angular/core';
import { ResourceType } from '../../types/resource-type.type';
import { ImagePageSurface } from './image-page-surface.interface';
export interface ImagePageTestConfig<T extends ImagePageSurface> {
  resourceType: ResourceType;
  pageClass: Type<T>;
  entity: { id: number };
  edit(page: T): void;
}
