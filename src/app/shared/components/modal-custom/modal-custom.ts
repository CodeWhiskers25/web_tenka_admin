import { Component, input, output } from '@angular/core';
import { AlertType } from '../../modules/types/alert-type';
import { ButtonCustom } from "../button-custom/button-custom";

@Component({
  selector: 'modal-custom',
  imports: [ButtonCustom],
  templateUrl: './modal-custom.html',
  styleUrl: './modal-custom.scss'
})
export class ModalCustom {
  typeAlert = input<AlertType|null>(null);
  msg = input<string>("");

  textOkButton = input<string|null>(null)
  buttonOkClick = output<void>();
  okDisabled = input<boolean>(false);
  okLoading = input<boolean>(false);
  textOkColor = input<string>("#ffffff")
  bgOkColor = input<string>("#7216bf")

  textCloseButton = input<string>("Cerrar")
  buttonCloseClick = output<void>();
  textCloseColor = input<string>("#ffffff")
  bgCloseColor = input<string>("#e8488a")

  onOkSubmit(): void {
    this.buttonOkClick.emit();
  }

  onCloseSubmit(): void {
    this.buttonCloseClick.emit();
  }

}
