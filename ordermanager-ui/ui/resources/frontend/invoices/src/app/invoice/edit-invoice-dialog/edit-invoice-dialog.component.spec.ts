import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

import { EditInvoiceDialogComponent } from './edit-invoice-dialog.component';
import { MessageService } from "primeng/api";
import { provideHttpClient, withInterceptorsFromDi } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { InputNumberModule } from "primeng/inputnumber";
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AUTH_TOKEN_KEY } from '../../common-utils/common-utils.constants';
import { InvoiceFormModel, InvoiceItemModel } from '../../domain/domain.invoiceformmodel';

describe('EditInvoiceDialogComponent', () => {
  let component: EditInvoiceDialogComponent;
  let fixture: ComponentFixture<EditInvoiceDialogComponent>;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    localStorage.setItem('remoteBackendURL', 'http://backend/');

    TestBed.configureTestingModule({
      imports: [EditInvoiceDialogComponent, InputNumberModule],
      providers: [
        MessageService,
        provideNoopAnimations(),
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting()
      ]
    });

    httpTestingController = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(EditInvoiceDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    flushInitialDropdownRequests();
  });

  afterEach(() => {
    httpTestingController.verify();
    localStorage.removeItem('remoteBackendURL');
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem('basicAuthKey');
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(component.personInvoiceSupplierRows).toEqual([{label: 'Acme GmbH', value: 1}, {label: 'Client', value: 2}]);
    expect(component.personInvoiceRecipientRows).toEqual(component.personInvoiceSupplierRows);
  });

  it('preselects supplier and recipient and keeps numeric IDs when saving', async () => {
    localStorage.setItem(AUTH_TOKEN_KEY, 'test');
    localStorage.setItem('basicAuthKey', 'Basic abc');
    fixture.detectChanges();
    httpTestingController.expectOne('http://backend/invoice/itemscatalogdropdown').flush([]);

    const invoice = Object.assign(new InvoiceFormModel(), {
      id: 10, invoiceNumber: 'A1', invoiceDescription: 'Services', rateType: 'HOURLY',
      creationDate: new Date(), invoiceDate: new Date(), totalSumNetto: 10, totalSumBrutto: 10,
      personSupplierId: 1, supplierFullName: 'Acme GmbH', personRecipientId: 2, recipientFullName: 'Client',
      invoiceItems: [Object.assign(new InvoiceItemModel(), {id: 1, amountItems: 1, itemPrice: 10})]
    });
    component.setEditingObject(invoice);
    component.setVisible(true);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const labels = Array.from(fixture.nativeElement.querySelectorAll('.invoice-edit-panel p-select .p-select-label'),
      (element: HTMLElement) => element.textContent?.trim());
    expect(labels).toEqual(['Hourly rate', 'Acme GmbH', 'Client']);
    expect(component.getControl('personSupplierId').value).toBe(1);
    expect(component.getControl('personRecipientId').value).toBe(2);

    const saved = vi.fn();
    component.editObjectChangedChanged.subscribe(saved);
    component.getControl('invoiceDescription').setValue('Updated services');
    component.putChangesBack();
    expect(saved).toHaveBeenCalledWith(expect.objectContaining({
      personSupplierId: 1, supplierFullName: 'Acme GmbH',
      personRecipientId: 2, recipientFullName: 'Client'
    }));
  });

  function flushInitialDropdownRequests(): void {
    const personDropdownRequest = httpTestingController.expectOne('http://backend/person/personsdropdown');
    expect(personDropdownRequest.request.method).toBe('GET');
    personDropdownRequest.flush([{label: 'Acme GmbH', value: '1'}, {label: 'Client', value: '2'}]);

  }
});
