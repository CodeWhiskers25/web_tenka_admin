import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize, switchMap } from 'rxjs';

import { SpinnerCustom } from '../../../shared/components/spinner-custom/spinner-custom';
import { ButtonCustom } from '../../../shared/components/button-custom/button-custom';
import { InputCustom } from '../../../shared/components/input-custom/input-custom';
import { AlertCustom } from '../../../shared/components/alert-custom/alert-custom';
import { SwitchCustom } from '../../../shared/components/switch-custom/switch-custom';
import { SelectCustom } from '../../../shared/components/select-custom/select-custom';
import { SelectOption } from '../../../shared/interfaces/select-option.interface';

import { FormUtils } from '../../../shared/utils/form-utils';
import ErrorResponseEnum from '../../../shared/modules/enums/error-response-enum';
import ErrorResponseI from '../../../shared/modules/interfaces/error-response-interface';

import { CompanyService } from '../../services/company-service';
import { CompanySettingsService } from '../../services/company-settings-service';
import { UserService } from '../../services/user-service';
import { CompanySettings } from '../../interfaces/company-settings.interface';
import { CurrencyPayload } from '../../interfaces/currency-payload.interface';
import { DeliveryPayload } from '../../interfaces/delivery-payload.interface';
import { InvoiceConfigPayload } from '../../interfaces/invoice-config-payload.interface';
import { OrderStartNumberPayload } from '../../interfaces/order-start-number-payload.interface';
import { TableRequiredPayload } from '../../interfaces/table-required-payload.interface';
import { SchedulePayload } from '../../interfaces/schedule-payload.interface';
import { CompanyTax } from '../../interfaces/company-tax.interface';
import { TaxesPayload } from '../../interfaces/taxes-payload.interface';
import { uniqueTaxIdsValidator } from '../../utils/unique-tax-ids.validator';

@Component({
  selector: 'app-company-settings-page',
  imports: [
    ReactiveFormsModule,
    SpinnerCustom,
    ButtonCustom,
    InputCustom,
    AlertCustom,
    SwitchCustom,
    SelectCustom,
  ],
  templateUrl: './company-settings-page.html',
  styleUrl: './company-settings-page.scss',
})
export class CompanySettingsPage {

  private fb = inject(FormBuilder);
  private companyService = inject(CompanyService);
  private settingsService = inject(CompanySettingsService);
  private userService = inject(UserService);

  canUpdate = this.userService.hasPermission('company-settings', 'U');

  currencyOptions: SelectOption[] = [
    { value: 'COP', label: 'COP - COLOMBIA' },
  ];

  paperSizeOptions: SelectOption[] = [
    { value: 'A4', label: 'A4' },
    { value: 'Carta', label: 'Carta' },
    { value: '80mm', label: '80mm (ticket)' },
    { value: '58mm', label: '58mm (ticket)' },
  ];

  settings = signal<CompanySettings | null>(null);
  isLoading = signal<boolean>(false);
  loadError = signal<string | null>(null);
  notFound = signal<boolean>(false);

  savingSchedule = signal<boolean>(false);
  savingDelivery = signal<boolean>(false);
  savingCurrency = signal<boolean>(false);
  savingInvoice = signal<boolean>(false);
  savingOrderStartNumber = signal<boolean>(false);
  savingTableRequired = signal<boolean>(false);
  savingTaxes = signal<boolean>(false);

  scheduleMessage = signal<string | null>(null);
  scheduleError = signal<string | null>(null);
  deliveryMessage = signal<string | null>(null);
  deliveryError = signal<string | null>(null);
  currencyMessage = signal<string | null>(null);
  currencyError = signal<string | null>(null);
  invoiceMessage = signal<string | null>(null);
  invoiceError = signal<string | null>(null);
  orderStartNumberMessage = signal<string | null>(null);
  orderStartNumberError = signal<string | null>(null);
  tableRequiredMessage = signal<string | null>(null);
  tableRequiredError = signal<string | null>(null);
  taxesMessage = signal<string | null>(null);
  taxesError = signal<string | null>(null);

  scheduleForm = this.fb.group(
    {
      openingTime: ['', [Validators.required]],
      closingTime: ['', [Validators.required]],
    },
    { validators: [FormUtils.openingBeforeClosing('openingTime', 'closingTime')] },
  );

  deliveryForm = this.fb.group({
    ownDelivery: [false],
  });

  currencyForm = this.fb.group({
    currency: ['', [Validators.required, Validators.pattern(FormUtils.currencyPattern)]],
  });

  invoiceForm = this.fb.group({
    paperSize: [''],
    showLogo: [false],
    footerText: [''],
    showTaxDetails: [false],
  });

  orderStartNumberForm = this.fb.group({
    orderStartNumber: [0, [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)]],
  });

  tableRequiredForm = this.fb.group({
    tableRequired: [false],
  });

  taxesForm = this.fb.group({
    taxes: this.fb.array<FormGroup>([], [uniqueTaxIdsValidator]),
  });

  get taxRows(): FormArray<FormGroup> {
    return this.taxesForm.controls.taxes;
  }

  constructor() {

    toObservable(this.companyService.activeCompany)
      .pipe(
        switchMap((company) => {
          if (!company) {
            this.settings.set(null);
            this.isLoading.set(false);
            return [];
          }
          this.beginLoad();
          return this.settingsService.getSettings(company.id).pipe(
            finalize(() => this.isLoading.set(false)),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe({
        next: (settings) => this.applySettings(settings),
        error: (error: HttpErrorResponse) => this.handleLoadError(error),
      });
  }

  private beginLoad(): void {
    this.isLoading.set(true);
    this.loadError.set(null);
    this.notFound.set(false);
    this.clearSectionMessages();
  }

  private applySettings(settings: CompanySettings): void {
    this.settings.set(settings);
    this.loadError.set(null);
    this.notFound.set(false);

    this.scheduleForm.reset({
      openingTime: settings.openingTime ?? '',
      closingTime: settings.closingTime ?? '',
    });
    this.deliveryForm.reset({
      ownDelivery: settings.ownDelivery ?? false,
    });
    this.currencyForm.reset({
      currency: settings.currency ?? '',
    });
    this.orderStartNumberForm.reset({
      orderStartNumber: settings.orderStartNumber ?? 0,
    });
    this.tableRequiredForm.reset({
      tableRequired: settings.tableRequired ?? false,
    });
    this.resetTaxRows(settings.taxes ?? []);
    this.invoiceForm.reset({
      paperSize: settings.invoiceConfig?.paperSize ?? '',
      showLogo: settings.invoiceConfig?.showLogo ?? false,
      footerText: settings.invoiceConfig?.footerText ?? '',
      showTaxDetails: settings.invoiceConfig?.showTaxDetails ?? false,
    });
  }

  private createTaxRow(tax: CompanyTax = { id: '', name: '', percent: 0 }): FormGroup {
    return this.fb.group({
      id: new FormControl(tax.id, [Validators.required, Validators.pattern(/\S/)]),
      name: new FormControl(tax.name, [Validators.required, Validators.pattern(/\S/)]),
      percent: new FormControl(tax.percent, [Validators.required, Validators.min(0), Validators.max(100)]),
    });
  }

  private resetTaxRows(taxes: CompanyTax[]): void {
    this.taxRows.clear();
    taxes.forEach((tax) => this.taxRows.push(this.createTaxRow(tax)));
    this.taxesForm.markAsPristine();
    this.taxesForm.markAsUntouched();
  }

  addTax(): void {
    this.taxRows.push(this.createTaxRow());
  }

  removeTax(index: number): void {
    this.taxRows.removeAt(index);
  }

  saveTaxes(): void {
    const companyId = this.activeCompanyId;
    if (!this.canUpdate() || companyId == null) return;
    if (this.taxesForm.invalid) {
      this.taxesForm.markAllAsTouched();
      return;
    }
    const body: TaxesPayload = {
      taxes: this.taxRows.getRawValue().map((row) => ({
        id: String(row['id']).trim(),
        name: String(row['name']).trim(),
        percent: Number(row['percent']),
      })),
    };
    this.savingTaxes.set(true);
    this.taxesMessage.set(null);
    this.taxesError.set(null);
    this.taxesForm.disable();
    this.settingsService.updateTaxes(companyId, body)
      .pipe(finalize(() => {
        this.savingTaxes.set(false);
        this.taxesForm.enable();
      }))
      .subscribe({
        next: (settings) => {
          this.applySettings(settings);
          this.taxesMessage.set('Impuestos actualizados correctamente.');
        },
        error: (error: HttpErrorResponse) => this.taxesError.set(this.mapError(error)),
      });
  }

  private handleLoadError(error: HttpErrorResponse): void {
    this.isLoading.set(false);
    if (error?.status === 404) {
      this.notFound.set(true);
      this.loadError.set(null);
      return;
    }
    this.notFound.set(false);
    this.loadError.set('No se pudo cargar la configuración de la compañía.');
  }

  private get activeCompanyId(): number | null {
    return this.companyService.activeCompany()?.id ?? null;
  }

  saveSchedule(): void {
    const companyId = this.activeCompanyId;
    if (!this.canUpdate() || companyId == null) return;

    if (this.scheduleForm.invalid) {
      this.scheduleForm.markAllAsTouched();
      return;
    }

    const { openingTime, closingTime } = this.scheduleForm.getRawValue();
    const body: SchedulePayload = {
      openingTime: openingTime ?? '',
      closingTime: closingTime ?? '',
    };

    this.savingSchedule.set(true);
    this.scheduleMessage.set(null);
    this.scheduleError.set(null);
    this.scheduleForm.disable();

    this.settingsService.updateSchedule(companyId, body)
      .pipe(finalize(() => {
        this.savingSchedule.set(false);
        this.scheduleForm.enable();
      }))
      .subscribe({
        next: (settings) => {
          this.applySettings(settings);
          this.scheduleMessage.set('Horario actualizado correctamente.');
        },
        error: (error: HttpErrorResponse) => this.scheduleError.set(this.mapError(error)),
      });
  }

  saveDelivery(): void {
    const companyId = this.activeCompanyId;
    if (!this.canUpdate() || companyId == null) return;

    const body: DeliveryPayload = {
      ownDelivery: this.deliveryForm.getRawValue().ownDelivery ?? false,
    };

    this.savingDelivery.set(true);
    this.deliveryMessage.set(null);
    this.deliveryError.set(null);
    this.deliveryForm.disable();

    this.settingsService.updateDelivery(companyId, body)
      .pipe(finalize(() => {
        this.savingDelivery.set(false);
        this.deliveryForm.enable();
      }))
      .subscribe({
        next: (settings) => {
          this.applySettings(settings);
          this.deliveryMessage.set('Entrega actualizada correctamente.');
        },
        error: (error: HttpErrorResponse) => this.deliveryError.set(this.mapError(error)),
      });
  }

  saveCurrency(): void {
    const companyId = this.activeCompanyId;
    if (!this.canUpdate() || companyId == null) return;

    if (this.currencyForm.invalid) {
      this.currencyForm.markAllAsTouched();
      return;
    }

    const body: CurrencyPayload = {
      currency: this.currencyForm.getRawValue().currency ?? '',
    };

    this.savingCurrency.set(true);
    this.currencyMessage.set(null);
    this.currencyError.set(null);
    this.currencyForm.disable();

    this.settingsService.updateCurrency(companyId, body)
      .pipe(finalize(() => {
        this.savingCurrency.set(false);
        this.currencyForm.enable();
      }))
      .subscribe({
        next: (settings) => {
          this.applySettings(settings);
          this.currencyMessage.set('Moneda actualizada correctamente.');
        },
        error: (error: HttpErrorResponse) => this.currencyError.set(this.mapError(error)),
      });
  }

  saveInvoice(): void {
    const companyId = this.activeCompanyId;
    if (!this.canUpdate() || companyId == null) return;

    const raw = this.invoiceForm.getRawValue();
    const body: InvoiceConfigPayload = {
      invoiceConfig: {
        paperSize: raw.paperSize ?? '',
        showLogo: raw.showLogo ?? false,
        footerText: raw.footerText ?? '',
        showTaxDetails: raw.showTaxDetails ?? false,
      },
    };

    this.savingInvoice.set(true);
    this.invoiceMessage.set(null);
    this.invoiceError.set(null);
    this.invoiceForm.disable();

    this.settingsService.updateInvoiceConfig(companyId, body)
      .pipe(finalize(() => {
        this.savingInvoice.set(false);
        this.invoiceForm.enable();
      }))
      .subscribe({
        next: (settings) => {
          this.applySettings(settings);
          this.invoiceMessage.set('Facturación actualizada correctamente.');
        },
        error: (error: HttpErrorResponse) => this.invoiceError.set(this.mapError(error)),
      });
  }

  saveOrderStartNumber(): void {
    const companyId = this.activeCompanyId;
    if (!this.canUpdate() || companyId == null) return;
    if (this.orderStartNumberForm.invalid) {
      this.orderStartNumberForm.markAllAsTouched();
      return;
    }
    const body: OrderStartNumberPayload = {
      orderStartNumber: Number(this.orderStartNumberForm.getRawValue().orderStartNumber),
    };
    this.savingOrderStartNumber.set(true);
    this.orderStartNumberMessage.set(null);
    this.orderStartNumberError.set(null);
    this.orderStartNumberForm.disable();
    this.settingsService.updateOrderStartNumber(companyId, body)
      .pipe(finalize(() => {
        this.savingOrderStartNumber.set(false);
        this.orderStartNumberForm.enable();
      }))
      .subscribe({
        next: (settings) => {
          this.applySettings(settings);
          this.orderStartNumberMessage.set('Numeración inicial actualizada correctamente.');
        },
        error: (error: HttpErrorResponse) => this.orderStartNumberError.set(this.mapError(error)),
      });
  }

  saveTableRequired(): void {
    const companyId = this.activeCompanyId;
    if (!this.canUpdate() || companyId == null) return;
    const body: TableRequiredPayload = {
      tableRequired: this.tableRequiredForm.getRawValue().tableRequired ?? false,
    };
    this.savingTableRequired.set(true);
    this.tableRequiredMessage.set(null);
    this.tableRequiredError.set(null);
    this.tableRequiredForm.disable();
    this.settingsService.updateTableRequired(companyId, body)
      .pipe(finalize(() => {
        this.savingTableRequired.set(false);
        this.tableRequiredForm.enable();
      }))
      .subscribe({
        next: (settings) => {
          this.applySettings(settings);
          this.tableRequiredMessage.set('Mesa obligatoria actualizada correctamente.');
        },
        error: (error: HttpErrorResponse) => this.tableRequiredError.set(this.mapError(error)),
      });
  }

  private mapError(httpError: HttpErrorResponse): string {
    const raw = httpError?.error;
    const error = (Array.isArray(raw) ? raw[0] : raw) as ErrorResponseI | undefined;
    const status = error?.status;

    const messages: Record<ErrorResponseEnum, string> = {
      [ErrorResponseEnum.AuthorizationRequired]: 'Se requiere autorización para realizar esta operación.',
      [ErrorResponseEnum.PasswordChangeRequired]: 'Debes cambiar tu contraseña antes de continuar.',
      [ErrorResponseEnum.InvalidToken]: 'La sesión no es válida. Inicia sesión nuevamente.',
      [ErrorResponseEnum.InvalidCredentials]: 'Las credenciales no son válidas.',
      [ErrorResponseEnum.InactiveUser]: 'El usuario está inactivo.',
      [ErrorResponseEnum.UserLogged]: 'La sesión está activa en otro dispositivo.',
      [ErrorResponseEnum.PermissionDenied]: 'No tienes permiso para realizar esta operación.',
    };

    if (status && Object.values(ErrorResponseEnum).includes(status)) {
      return messages[status];
    }

    return 'La operación no pudo completarse.';
  }

  private clearSectionMessages(): void {
    this.scheduleMessage.set(null);
    this.scheduleError.set(null);
    this.deliveryMessage.set(null);
    this.deliveryError.set(null);
    this.currencyMessage.set(null);
    this.currencyError.set(null);
    this.invoiceMessage.set(null);
    this.invoiceError.set(null);
    this.orderStartNumberMessage.set(null);
    this.orderStartNumberError.set(null);
    this.tableRequiredMessage.set(null);
    this.tableRequiredError.set(null);
    this.taxesMessage.set(null);
    this.taxesError.set(null);
  }
}
