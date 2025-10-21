import React from 'react';
import { SaleItem, SizeStock } from '../types';
import { Input } from './common/Input';
import { Select } from './common/Select';
import { Button } from './common/Button';
import { FiTrash2 } from 'react-icons/fi';

interface SaleItemRowProps {
  item: SaleItem;
  index: number;
  onUpdateItem: (index: number, updatedItem: SaleItem) => void;
  onRemoveItem: (index: number) => void;
}

export const SaleItemRow: React.FC<SaleItemRowProps> = ({ item, index, onUpdateItem, onRemoveItem }) => {
  const [isEditingCustomSize, setIsEditingCustomSize] = React.useState(false);
  const isManual = item.isManual || false;

  // For non-manual products, get stock info
  const selectedSizeStockInfo = !isManual && item.product ? item.product.sizes.find(s => s.size === item.selectedSize) : undefined;
  const currentSizeStock = isEditingCustomSize ? Infinity : (selectedSizeStockInfo ? selectedSizeStockInfo.stock : (isManual ? Infinity : 0)); // Manual items and custom sizes have infinite stock
  const isOutOfStock = isEditingCustomSize ? false : (!isManual && currentSizeStock === 0 && (item.product?.sizes?.length || 0) > 0); // True if selected size exists but has 0 stock

  const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let newQuantity = parseInt(e.target.value, 10);
    if (isNaN(newQuantity) || newQuantity < 1) {
      newQuantity = 1;
    }

    if (!isManual && newQuantity > currentSizeStock) {
        newQuantity = currentSizeStock;
        if (currentSizeStock > 0) { 
            alert(`Max quantity for ${item.product?.title} (Size: ${item.selectedSize}) is ${currentSizeStock} due to stock limits.`);
        }
    }
    onUpdateItem(index, { ...item, quantity: newQuantity, manualQuantity: isManual ? newQuantity : undefined });
  };

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let newPrice = parseFloat(e.target.value);
    if (isNaN(newPrice) || newPrice < 0) {
      newPrice = 0;
    }
    onUpdateItem(index, { ...item, unitPrice: newPrice });
  };

  const handleSizeChange = (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
    const newSize = e.target.value;
    if (isManual) {
      onUpdateItem(index, { ...item, manualSelectedSize: newSize, selectedSize: newSize });
      return;
    }

    // If we are editing a custom size, don't apply stock-based quantity logic
    if (isEditingCustomSize) {
      onUpdateItem(index, { ...item, selectedSize: newSize });
      return;
    }

    const newSizeStockInfo = item.product?.sizes.find(s => s.size === newSize);
    const newSelectedSizeStock = newSizeStockInfo ? newSizeStockInfo.stock : 0;
    let newQuantity = item.quantity;
    if (newQuantity > newSelectedSizeStock) {
        newQuantity = newSelectedSizeStock > 0 ? 1 : 0;
    }
    if(newSelectedSizeStock === 0 && newSizeStockInfo) {
        newQuantity = 0;
    }
    onUpdateItem(index, { ...item, selectedSize: newSize, quantity: newQuantity });
  };

  const handleNoteChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onUpdateItem(index, { ...item, note: e.target.value });
  };

  const displayTitle = isManual ? item.manualTitle : item.product?.title;
  const displayQuantity = isManual ? (item.quantity || 0) : (item.quantity || 0);

  const finalPrice = ((item.unitPrice || 0) * displayQuantity).toFixed(2);

  const sizeOptions = !isManual && item.product?.sizes ? item.product.sizes.map((s: SizeStock) => ({
    value: s.size,
    label: `${s.size} (Stock: ${s.stock})`,
  })) : [];

  const showManualSizeInput = !isManual && (!item.product?.sizes || item.product.sizes.length === 0);



  return (
    <tr className={`border-b border-gray-200 hover:bg-gray-50 transition-colors duration-150 ${isOutOfStock ? 'opacity-70 bg-red-50' : ''}`}>
      <td className="px-4 py-3 text-sm text-gray-700 whitespace-nowrap">{displayTitle}</td>
      <td className="px-4 py-3">
        {isManual ? (
          <span className="text-gray-400">N/A</span>
        ) : (
          <img src={item.product?.image} alt={item.product?.title} className="w-12 h-12 object-cover rounded-md" onError={(e) => (e.currentTarget.src = 'https://via.placeholder.com/40?text=No+Img')}/>
        )}
      </td>
      <td className="px-4 py-3 text-sm text-gray-500">{isManual ? (item.manualCode || 'N/A') : item.product?.code}</td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          {!isEditingCustomSize ? (
            !isManual && item.product?.sizes && item.product.sizes.length > 0 ? (
              <Select
                value={item.selectedSize}
                onChange={handleSizeChange}
                options={sizeOptions}
                className="w-32 text-xs"
                disabled={item.product.sizes.length === 0}
              />
            ) : showManualSizeInput ? (
              <Input
                type="text"
                value={item.selectedSize}
                onChange={handleSizeChange}
                placeholder="Enter size"
                className="w-32 text-xs"
              />
            ) : (
              <span className="text-sm text-gray-500">{isManual ? (item.manualSelectedSize || 'N/A') : (item.selectedSize || '-')}</span>
            )
          ) : (
            <Input
              type="text"
              value={item.selectedSize}
              onChange={handleSizeChange}
              placeholder="Enter custom size"
              className="w-32 text-xs"
            />
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setIsEditingCustomSize(prev => {
                const newEditingState = !prev;
                if (!newEditingState) { // If switching back to predefined
                  // Re-evaluate quantity based on current selected size's stock
                  const currentSelectedSizeStockInfo = !isManual && item.product ? item.product.sizes.find(s => s.size === item.selectedSize) : undefined;
                  const currentSelectedSizeStock = currentSelectedSizeStockInfo ? currentSelectedSizeStockInfo.stock : 0;
                  let newQuantity = item.quantity;
                  if (newQuantity > currentSelectedSizeStock) {
                    newQuantity = currentSelectedSizeStock > 0 ? 1 : 0;
                  }
                  if (currentSelectedSizeStock === 0 && currentSelectedSizeStockInfo) {
                    newQuantity = 0;
                  }
                  onUpdateItem(index, { ...item, quantity: newQuantity });
                }
                return newEditingState;
              });
            }}
          >
            {isEditingCustomSize ? 'Use Predefined' : 'New Size'}
          </Button>
        </div>
      </td>
      <td className="px-4 py-3 text-sm text-gray-500">{isManual ? item.manualManufacturerName || 'N/A' : item.product?.manufacturerName}</td>
      <td className="px-4 py-3">
        <Input
          type="number"
          value={displayQuantity}
          onChange={handleQuantityChange}
          min="0"
          max={isManual ? undefined : (currentSizeStock > 0 ? currentSizeStock : 0)}
          className="w-20 text-sm text-center"
          disabled={isOutOfStock && !isManual}
        />
         {!isManual && currentSizeStock > 0 && displayQuantity >= currentSizeStock && <p className="text-xs text-orange-500 mt-1">Max stock</p>}
         {!isManual && isOutOfStock && <p className="text-xs text-red-500 mt-1">Out of stock</p>}
         {!isManual && item.product?.sizes.length === 0 && <p className="text-xs text-gray-400 mt-1">No sizes</p>}
      </td>
      <td className="px-4 py-3 text-sm text-gray-700">
        <Input
          type="number"
          value={item.unitPrice || 0}
          onChange={handlePriceChange}
          min="0"
          step="0.01"
          className="w-24 text-sm text-center"
        />
      </td>
      <td className="px-4 py-3 text-sm font-semibold text-indigo-600">€{finalPrice}</td>
      <td className="px-4 py-3">
        <Input
          type="text"
          value={item.note}
          onChange={handleNoteChange}
          placeholder="Optional note..."
          className="w-full text-xs"
          disabled={isOutOfStock && !isManual}
        />
      </td>
      <td className="px-4 py-3 text-center">
        <Button variant="ghost" size="sm" onClick={() => onRemoveItem(index)} aria-label="Remove item">
          <FiTrash2 className="text-red-500 hover:text-red-700" />
        </Button>
      </td>
    </tr>
  );
};