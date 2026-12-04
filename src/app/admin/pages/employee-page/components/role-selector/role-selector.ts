import { Component, input, model } from '@angular/core';
import { Role } from '../../../../interfaces/role.interface';
import { SwitchCustom } from '../../../../../shared/components/switch-custom/switch-custom';
import { SpinnerCustom } from '../../../../../shared/components/spinner-custom/spinner-custom';

@Component({
  selector: 'app-role-selector',
  imports: [SwitchCustom, SpinnerCustom],
  templateUrl: './role-selector.html',
  styleUrl: './role-selector.scss',
})
export class RoleSelector {
  roles = input<Role[]>([]);
  isLoading = input(false);
  hint = input('Selecciona los roles que deseas asignar al nuevo empleado.');
  selected = model<number[]>([]);

  isSelected(roleId: number): boolean {
    return this.selected().includes(roleId);
  }

  setSelected(roleId: number, checked: boolean): void {
    const withoutRole = this.selected().filter((id) => id !== roleId);
    this.selected.set(checked ? [...withoutRole, roleId] : withoutRole);
  }
}
