import React, { useState, useEffect, useMemo } from 'react';
import { Button } from './common/Button';
import { Input } from './common/Input';
import { Select } from './common/Select';
import { useLanguage } from '../contexts/LanguageContext';
import { Manufacturer } from '../types';

interface ManualProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (product: { title: string; code: string; price: number; quantity: number; selectedSize: string; manufacturerId?: string; manufacturerName?: string; }) => void;
  manufacturers: Manufacturer[];
}

export const ManualProductModal: React.FC<ManualProductModalProps> = ({ isOpen, onClose, onSave, manufacturers }) => {
  const { t } = useLanguage();
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [price, setPrice] = useState<number | string>('');
  const [quantity, setQuantity] = useState<number | string>(1);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedManufacturerId, setSelectedManufacturerId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTitle('');
      setCode('');
      setPrice('');
      setQuantity(1);
      setSelectedSize('');
      setSelectedManufacturerId('');
      setError(null);
    }
  }, [isOpen]);

  const handleSave = () => {
    setError(null);
    const parsedPrice = parseFloat(String(price));
    const parsedQuantity = parseInt(String(quantity), 10);

    if (!title.trim()) {
      setError(t('manualProductModal.titleRequired'));
      return;
    }
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      setError(t('manualProductModal.invalidPrice'));
      return;
    }
    if (isNaN(parsedQuantity) || parsedQuantity <= 0) {
      setError(t('manualProductModal.invalidQuantity'));
      return;
    }

    const selectedManufacturer = manufacturers.find(m => m.id === selectedManufacturerId);

    onSave({
      title: title.trim(),
      code: code.trim(),
      price: parsedPrice,
      quantity: parsedQuantity,
      selectedSize: selectedSize.trim(),
      manufacturerId: selectedManufacturerId,
      manufacturerName: selectedManufacturer ? selectedManufacturer.name : undefined,
    });
    onClose();
  };

  const manufacturerOptions = useMemo(() => {
    return [
      { value: '', label: t('common.selectManufacturer') },
      ...manufacturers.map(man => ({ value: man.id, label: man.name }))
    ];
  }, [manufacturers, t]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex justify-center items-center">
      <div className="bg-white p-8 rounded-lg shadow-xl max-w-md w-full mx-4">
        <h2 className="text-2xl font-bold mb-6 text-gray-800">{t('manualProductModal.title')}</h2>
        {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4" role="alert">{error}</div>}
        
        <div className="space-y-4 mb-6">
          <Input
            label={t('manualProductModal.productNameLabel')}
            id="manualProductName"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('manualProductModal.productNamePlaceholder')}
            required
          />
          <Input
            label={t('manualProductModal.codeLabel')}
            id="manualProductCode"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={t('manualProductModal.codePlaceholder')}
          />
          <Select
            label={t('common.manufacturer')}
            id="manualProductManufacturer"
            value={selectedManufacturerId}
            onChange={(e) => setSelectedManufacturerId(e.target.value)}
            options={manufacturerOptions}
          />
          <Input
            label={t('manualProductModal.priceLabel')}
            id="manualProductPrice"
            type="number"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0.00"
            step="0.01"
            min="0.01"
            required
          />
          <Input
            label={t('manualProductModal.quantityLabel')}
            id="manualProductQuantity"
            type="number"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            min="1"
            required
          />
          <Input
            label={t('manualProductModal.sizeLabel')}
            id="manualProductSize"
            value={selectedSize}
            onChange={(e) => setSelectedSize(e.target.value)}
            placeholder={t('manualProductModal.sizePlaceholder')}
          />
        </div>

        <div className="flex justify-end space-x-3">
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" onClick={handleSave}>
            {t('common.add')}
          </Button>
        </div>
      </div>
    </div>
  );
};