
import React, { useMemo } from 'react';
import { SaleItemRecord, Manufacturer } from '../types';
import { Input } from './common/Input';
import { Select } from './common/Select';
import { Button } from './common/Button';
import { FiTrash2 } from 'react-icons/fi';
import { useLanguage } from '../contexts/LanguageContext';

interface EditSaleItemRowProps {
  item: SaleItemRecord;
  index: number;
  onUpdateItem: (index: number, updatedItem: SaleItemRecord) => void;
  onRemoveItem: (index: number) => void;
  manufacturers: Manufacturer[];
}

export const EditSaleItemRow: React.FC<EditSaleItemRowProps> = ({ item, index, onUpdateItem, onRemoveItem, manufacturers }) => {
  const { t } = useLanguage();

  const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let newQuantity = parseInt(e.target.value, 10);
    if (isNaN(newQuantity) || newQuantity < 1) {
      newQuantity = 1;
    }
    onUpdateItem(index, { ...item, quantity: newQuantity });
  };

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let newPrice = parseFloat(e.target.value);
    if (isNaN(newPrice) || newPrice < 0) {
      newPrice = 0;
    }
    onUpdateItem(index, { ...item, unitPrice: newPrice });
  };

  const handleSizeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newSize = e.target.value;
    onUpdateItem(index, { ...item, selectedSize: newSize });
  };

  const handleManufacturerChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newManufacturerId = e.target.value;
    const selectedManufacturer = manufacturers.find(m => m.id === newManufacturerId);
    onUpdateItem(index, { 
      ...item, 
      manufacturerId: newManufacturerId,
      manufacturerName: selectedManufacturer ? selectedManufacturer.name : undefined,
    });
  };

  const manufacturerOptions = useMemo(() => {
    return [
      { value: '', label: t('common.selectManufacturer') },
      ...manufacturers.map(man => ({ value: man.id, label: man.name }))
    ];
  }, [manufacturers, t]);

  const finalPrice = (item.unitPrice * item.quantity).toFixed(2);

  return (
    <tr className="border-b border-gray-200 hover:bg-gray-50 transition-colors duration-150">
      <td className="px-4 py-3 text-sm text-gray-700 whitespace-nowrap">{item.title}</td>
      <td className="px-4 py-3">
        <img src={item.image} alt={item.title} className="w-12 h-12 object-cover rounded-md" onError={(e) => (e.currentTarget.src = 'https://via.placeholder.com/40?text=No+Img')}/>
      </td>
      <td className="px-4 py-3 text-sm text-gray-500">{item.code}</td>
      <td className="px-4 py-3">
        {item.productId ? (
          <Select
            value={item.manufacturerId || ''}
            onChange={handleManufacturerChange}
            options={manufacturerOptions}
            className="w-32 text-xs"
          />
        ) : (
          <Input
            type="text"
            value={item.manufacturerName || ''}
            onChange={(e) => onUpdateItem(index, { ...item, manufacturerName: e.target.value })}
            placeholder={t('common.manufacturer')}
            className="w-32 text-xs"
          />
        )}
      </td>
      <td className="px-4 py-3">
        <Input
          type="text"
          value={item.selectedSize}
          onChange={handleSizeChange}
          placeholder="Enter size"
          className="w-32 text-xs"
        />
      </td>
      <td className="px-4 py-3">
        <Input
          type="number"
          value={item.quantity}
          onChange={handleQuantityChange}
          min="1"
          className="w-20 text-sm text-center"
        />
      </td>
      <td className="px-4 py-3 text-sm text-gray-700">
        <Input
          type="number"
          value={item.unitPrice}
          onChange={handlePriceChange}
          min="0"
          step="0.01"
          className="w-24 text-sm text-center"
        />
      </td>
      <td className="px-4 py-3 text-sm font-semibold text-indigo-600">€{finalPrice}</td>
      <td className="px-4 py-3 text-center">
        <Button variant="ghost" size="sm" onClick={() => onRemoveItem(index)} aria-label="Remove item">
          <FiTrash2 className="text-red-500 hover:text-red-700" />
        </Button>
      </td>
    </tr>
  );
};
