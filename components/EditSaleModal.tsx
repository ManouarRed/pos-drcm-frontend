import React, { useState, useEffect, useMemo } from 'react';
import { SubmittedSale, SaleItemRecord, PaymentMethod, Manufacturer } from '../types';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Select } from '@/components/common/Select';
import { EditSaleItemRow } from './EditSaleItemRow'; // Re-using SaleItemRow for editing
import { useLanguage } from '../contexts/LanguageContext';
import { ALL_MANUFACTURERS_ID } from '../constants';

interface EditSaleModalProps {
  sale: SubmittedSale;
  onClose: () => void;
  onSave: (updatedSale: SubmittedSale) => void;
  manufacturers: Manufacturer[];
}

export const EditSaleModal: React.FC<EditSaleModalProps> = ({ sale, onClose, onSave, manufacturers }) => {
  const { t } = useLanguage();
  const [editedSale, setEditedSale] = useState<SubmittedSale>(sale);
  const [selectedManufacturerFilterId, setSelectedManufacturerFilterId] = useState<string>(ALL_MANUFACTURERS_ID);

  useEffect(() => {
    setEditedSale(sale);
  }, [sale]);

  useEffect(() => {
    const subtotal = editedSale.items.reduce((sum, item) => {
      const unitPrice = item.unitPrice || 0;
      const quantity = item.quantity || 0;
      return sum + (unitPrice * quantity);
    }, 0);
    const newTotalAmount = subtotal - (editedSale.discount || 0);
    if (newTotalAmount !== editedSale.totalAmount) {
        setEditedSale(prev => ({ ...prev, totalAmount: newTotalAmount }));
    }
  }, [editedSale.items, editedSale.discount, editedSale.totalAmount]);

  const handleDiscountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newDiscount = parseFloat(e.target.value) || 0;
    setEditedSale(prev => ({ ...prev, discount: newDiscount }));
  };

  const handleItemUpdate = (index: number, updatedItem: SaleItemRecord) => {
    setEditedSale(prev => {
      const newItems = [...prev.items];
      newItems[index] = updatedItem;
      return { ...prev, items: newItems };
    });
  };

  const handleItemRemove = (index: number) => {
    setEditedSale(prev => {
      const newItems = prev.items.filter((_, i) => i !== index);
      return { ...prev, items: newItems };
    });
  };

  const handlePaymentMethodChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setEditedSale(prev => ({ ...prev, paymentMethod: e.target.value as PaymentMethod }));
  };

  const handleNotesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEditedSale(prev => ({ ...prev, notes: e.target.value }));
  };

  const paymentMethodOptions = Object.values(PaymentMethod).map(method => ({
    value: method,
    label: t(`paymentMethods.${method}`),
  }));

  const manufacturerOptions = useMemo(() => {
    return [
      { value: ALL_MANUFACTURERS_ID, label: t('posForm.allManufacturersOption') },
      ...manufacturers.map(man => ({ value: man.id, label: man.name }))
    ];
  }, [manufacturers, t]);

  const filteredItems = useMemo(() => {
    if (selectedManufacturerFilterId === ALL_MANUFACTURERS_ID) {
      return editedSale.items;
    }
    return editedSale.items.filter(item => 
      item.manufacturerId === selectedManufacturerFilterId || 
      (item.manufacturerId === undefined && item.manufacturerName === manufacturers.find(m => m.id === selectedManufacturerFilterId)?.name)
    );
  }, [editedSale.items, selectedManufacturerFilterId, manufacturers]);

  return (
    <Modal isOpen={true} onClose={onClose} title={t('editSaleModal.title', { saleId: sale.id.substring(0, 8) })}> 
      <div className="p-4">
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700">{t('common.date')}:</label>
          <p className="mt-1 text-sm text-gray-900">{new Date(editedSale.submissionDate).toLocaleString()}</p>
        </div>
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700">{t('salesHistory.submittedBy')}:</label>
          <p className="mt-1 text-sm text-gray-900">{editedSale.submitted_by_username || 'N/A'}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className="w-full">
                <label htmlFor="paymentMethod" className="block text-sm font-medium text-gray-700">{t('common.paymentMethod')}:</label>
                <Select
                    id="paymentMethod"
                    value={editedSale.paymentMethod}
                    onChange={handlePaymentMethodChange}
                    options={paymentMethodOptions}
                    className="mt-1 block w-full"
                />
            </div>
            <div className="w-full">
                <label htmlFor="manufacturerFilter" className="block text-sm font-medium text-gray-700">{t('common.manufacturer')}:</label>
                <Select
                    id="manufacturerFilter"
                    value={selectedManufacturerFilterId}
                    onChange={(e) => setSelectedManufacturerFilterId(e.target.value)}
                    options={manufacturerOptions}
                    className="mt-1 block w-full"
                />
            </div>
        </div>

        <div className="mb-4">
          <label htmlFor="notes" className="block text-sm font-medium text-gray-700">{t('common.notes')}:</label>
          <Input
            id="notes"
            type="text"
            value={editedSale.notes || ''}
            onChange={handleNotesChange}
            className="mt-1 block w-full"
            placeholder={t('editSaleModal.notesPlaceholder')}
          />
        </div>

        <h3 className="text-lg font-medium text-gray-900 mb-3">{t('editSaleModal.items')}:</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('common.title')}</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('common.image')}</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('common.code')}</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('common.manufacturer')}</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('common.size')}</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('common.quantity')}</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('common.price')}</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('common.total')}</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"></th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredItems.map((item, index) => (
                <EditSaleItemRow
                  key={index} 
                  item={item}
                  index={index}
                  onUpdateItem={handleItemUpdate}
                  onRemoveItem={handleItemRemove}
                  manufacturers={manufacturers}
                />
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 text-right space-y-2">
          <div className="flex items-center justify-end space-x-2">
            <p className="text-lg font-medium text-gray-600">{t('posForm.discountLabel')}</p>
            <Input
              type="number"
              value={editedSale.discount || 0}
              onChange={handleDiscountChange}
              className="w-24"
              placeholder="0.00"
            />
          </div>
          <p className="text-xl font-semibold text-gray-800">
            {t('posForm.totalLabel')}: <span className="text-indigo-600">€{editedSale.totalAmount.toFixed(2)}</span>
          </p>
        </div>

        <div className="mt-6 flex justify-end space-x-3">
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" onClick={() => onSave(editedSale)}>
            {t('common.save')}
          </Button>
        </div>
      </div>
    </Modal>
  );
};