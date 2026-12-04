import { AbstractControl, FormControl, FormGroup, ValidationErrors, ValidatorFn } from "@angular/forms";

export function getControl(form: FormGroup, name: string): FormControl {
  return form.controls[name] as unknown as FormControl;
}

export class FormUtils {
    static namePattern = '([a-zA-Z]+) ([a-zA-Z]+)';
    static emailPattern = '^[a-z0-9._%+-]+@[a-z0-9.-]+\\.[a-z]{2,4}$';
    static notOnlySpacesPattern = '^[a-zA-Z0-9]+$';
    static currencyPattern = '^[A-Z]{3}$';

    static truncate(text: string | null | undefined, maxLength: number, ellipsis = '…'): string {
        if (!text) {
            return '';
        }
        if (text.length <= maxLength) {
            return text;
        }
        return text.slice(0, maxLength) + ellipsis;
    }

    static getTextError(errors: ValidationErrors): string | null {
        for(const key of Object.keys(errors)) {
            switch(key){
                case 'required':
                    return 'Este campo es requerido';

                case 'minlength':
                    return `Mínimo de ${errors['minlength'].requiredLength} caracteres`;

                case 'maxlength':
                    return `Máximo de ${errors['maxlength'].requiredLength} caracteres`;

                case 'min':
                    return `Valor mínimo de ${errors['min'].min}`;

                case 'max':
                    return `Valor máximo de ${errors['max'].max}`;

                case 'email':
                    return `El valor ingresado no es un correo electrónico`;

                case 'emailTaken':
                    return `El correo electrónico ya esta siendo usado`;

                case 'noStrider':
                    return `No se puede usar el username strider`;

                case 'pattern':
                    if(errors['pattern'].requiredPattern === FormUtils.emailPattern){
                        return `El valor ingresado no parece un correo electrónico`
                    }
                    if(errors['pattern'].requiredPattern === FormUtils.currencyPattern){
                        return `La moneda debe tener 3 letras mayúsculas (p. ej. COP)`
                    }
                    return `Error de patrón contra expresión regular`;

                case 'isNotEqual':
                    return 'Los campos no coinciden';

                case 'openingAfterClosing':
                    return 'La hora de apertura debe ser anterior a la de cierre';

                case 'notInteger':
                    return 'Debe ser un número entero';

                case 'documentType':
                    return 'Selecciona un tipo de documento válido';

                default:
                    return `Error no controlado`;
            }
        }
        return null;
    }

    static integer(control: AbstractControl): ValidationErrors | null {
        const value = control.value;
        if (value === null || value === undefined || value === '') {
            return null;
        }
        return Number.isInteger(Number(value)) ? null : { notInteger: true };
    }

    static isFieldOneEqualFieldTwo(field1: string, field2: string) : ValidatorFn {
        return (formGroup: AbstractControl) => {
        const field1Value = formGroup.get(field1)?.value;
        const field2Value = formGroup.get(field2)?.value;

        return field1Value === field2Value ? null : { isNotEqual: true};
        }
    }

    static openingBeforeClosing(openingField: string, closingField: string) : ValidatorFn {
        return (formGroup: AbstractControl): ValidationErrors | null => {
            const opening = formGroup.get(openingField)?.value;
            const closing = formGroup.get(closingField)?.value;

            if (!opening || !closing) {
                return null;
            }

            return opening < closing ? null : { openingAfterClosing: true };
        }
    }
}