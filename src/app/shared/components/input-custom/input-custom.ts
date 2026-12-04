import { Component, computed, input, output } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { FormUtils } from '../../utils/form-utils';

type inputType = "text" | "number" | "email" | "password" | "date" | "time"

@Component({
  selector: 'input-custom',
  imports: [ReactiveFormsModule],
  templateUrl: './input-custom.html',
  styleUrl: './input-custom.scss'
})
export class InputCustom {
  type = input<inputType>("text")
  controlForm = input<FormControl | null>(null)
  msgError = input<string | null>(null)

  bgColor = input<string>("var(--color-input)")
  isBorder = input<boolean>(true);

  placeholder = input<string>("")
  valueChange = output<string | number>();

  isIconRight = input<boolean>(false);
  iconPath = input<string | null>(null);

  fielError = computed(() => {

      if(!this.controlForm()) return null

      const error = this.controlForm()!.errors ?? {};

      return FormUtils.getTextError(error);
    }
  )


  onInputChange(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    this.valueChange.emit(inputElement.value);
  }
}
