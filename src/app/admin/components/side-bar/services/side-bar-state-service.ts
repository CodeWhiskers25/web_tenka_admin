import { Injectable, signal } from '@angular/core';

const SINGLE_OPEN_STORAGE_KEY = 'sidebar-single-open';

@Injectable({ providedIn: 'root' })
export class SideBarStateService {
  singleOpen = signal<boolean>(localStorage.getItem(SINGLE_OPEN_STORAGE_KEY) === 'true');
  openIds = signal<string[]>([]);

  isOpen(id: string): boolean {
    return this.openIds().includes(id);
  }

  toggle(id: string): void {
    if (this.isOpen(id)) {
      this.openIds.update(ids => ids.filter(openId => openId !== id));
      return;
    }
    this.openIds.update(ids => (this.singleOpen() ? [id] : [...ids, id]));
  }

  setSingleOpen(value: boolean, parentIds: string[], activeParentId: string | null): void {
    this.singleOpen.set(value);
    localStorage.setItem(SINGLE_OPEN_STORAGE_KEY, String(value));
    this.reset(parentIds, activeParentId);
  }

  reset(parentIds: string[], activeParentId: string | null): void {
    if (!this.singleOpen()) {
      this.openIds.set(parentIds);
      return;
    }
    this.openIds.set(activeParentId ? [activeParentId] : []);
  }
}
