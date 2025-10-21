
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Product, SaleItem, Category, PaymentMethod, SaleItemWithFinalPrice, SizeStock, Manufacturer } from '../types';
import { PAYMENT_METHODS } from '../constants';
import { productService } from '../services/productService';
import { Input } from './common/Input';
import { Select } from './common/Select';
import { Button } from './common/Button';
import { SaleItemRow } from './SaleItemRow';
import { FiSearch, FiPlus } from 'react-icons/fi';
import { ManualProductModal } from './ManualProductModal'; // Import the new modal
import { v4 as uuidv4 } from 'uuid'; // Import uuid for unique IDs
import { useLanguage } from '../contexts/LanguageContext'; // Import useLanguage
import { SuccessAnimation } from './common/SuccessAnimation';

function debounce<F extends (...args: any[]) => any>(func: F, waitFor: number) {
  let timeout: ReturnType<typeof setTimeout> | null = null;
  const debounced = (...args: Parameters<F>) => {
    if (timeout !== null) {
      clearTimeout(timeout);
      timeout = null;
    }
    timeout = setTimeout(() => func(...args), waitFor);
  };
  return debounced as (...args: Parameters<F>) => ReturnType<F>;
}

const ALL_CATEGORIES_ID = "All Categories"; 
const ALL_MANUFACTURERS_ID = "All Manufacturers";

export const POSForm: React.FC = () => {
  const { t } = useLanguage(); 
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState<boolean>(true);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(ALL_CATEGORIES_ID);
  
  const [manufacturers, setManufacturers] = useState<Manufacturer[]>([]);
  const [isLoadingManufacturers, setIsLoadingManufacturers] = useState<boolean>(true);
  const [manufacturerError, setManufacturerError] = useState<string | null>(null);
  const [selectedManufacturerId, setSelectedManufacturerId] = useState<string>(ALL_MANUFACTURERS_ID);

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [isLoadingSearch, setIsLoadingSearch] = useState<boolean>(false);
  
  const [saleItems, setSaleItems] = useState<SaleItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PAYMENT_METHODS[0]);
  const [discount, setDiscount] = useState<number>(0);
  const [showSearchResults, setShowSearchResults] = useState<boolean>(false);
  
  const [submissionStatus, setSubmissionStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false); // For submit sale loading state
  const [isManualProductModalOpen, setIsManualProductModalOpen] = useState<boolean>(false); // State for manual product modal

  useEffect(() => {
    const loadCategories = async () => {
      setIsLoadingCategories(true);
      setCategoryError(null);
      try {
        const fetchedCategoriesResponse = await productService.fetchAllCategories();
        setCategories(fetchedCategoriesResponse);
      } catch (error) {
        console.error("Failed to load categories:", error);
        setCategoryError(t('errors.failedToLoadData', { entity: t('common.category', {count: 2}) }));
      } finally {
        setIsLoadingCategories(false);
      }
    };
    loadCategories();
  }, [t]);

  useEffect(() => {
    const loadManufacturers = async () => {
      setIsLoadingManufacturers(true);
      setManufacturerError(null);
      try {
        const fetchedManufacturers = await productService.fetchManufacturers();
        setManufacturers(fetchedManufacturers);
      } catch (error) {
        console.error("Failed to load manufacturers:", error);
        setManufacturerError(t('errors.failedToLoadData', { entity: t('common.manufacturer', {count: 2}) }));
      } finally {
        setIsLoadingManufacturers(false);
      }
    };
    loadManufacturers();
  }, [t]);

  const debouncedSearch = useCallback(
    debounce(async (term: string, categoryIdToSearch: string, manufacturerIdToSearch: string) => {
      if (term.trim().length < 2 && categoryIdToSearch === ALL_CATEGORIES_ID && manufacturerIdToSearch === ALL_MANUFACTURERS_ID) { 
        setSearchResults([]);
        setIsLoadingSearch(false);
        setShowSearchResults(false);
        return;
      }
      setIsLoadingSearch(true);
      try {
        const results = await productService.fetchProducts(
          term, 
          categoryIdToSearch === ALL_CATEGORIES_ID ? undefined : categoryIdToSearch,
          manufacturerIdToSearch === ALL_MANUFACTURERS_ID ? undefined : manufacturerIdToSearch
        );
        setSearchResults(results);
        setShowSearchResults(true);
      } catch (error) {
        console.error("Error fetching products:", error);
        setSearchResults([]);
      } finally {
        setIsLoadingSearch(false);
      }
    }, 500),
    []
  );

  useEffect(() => {
    debouncedSearch(searchTerm, selectedCategoryId, selectedManufacturerId);
  }, [searchTerm, selectedCategoryId, selectedManufacturerId, debouncedSearch]);

  const addProductToSale = (product: Product) => {
    if ((product.totalStock ?? 0) === 0 && product.sizes.length > 0) {
      alert(t('posForm.outOfStockTooltip', { productTitle: product.title }));
      return;
    }

    let defaultSizeInfo: SizeStock | undefined = product.sizes.find(s => s.stock > 0);
    if (!defaultSizeInfo && product.sizes.length > 0) {
      defaultSizeInfo = product.sizes[0]; // Fallback to first size if all are 0 stock
    }
    
    const defaultSizeName = defaultSizeInfo ? defaultSizeInfo.size : '';
    const defaultSizeStock = defaultSizeInfo ? defaultSizeInfo.stock : 0;

    if (product.sizes.length === 0) {
        const newSaleItem: SaleItem = {
            id: uuidv4(),
            product,
            title: product.title, // Explicitly set title
            code: product.code,   // Explicitly set code
            selectedSize: '', 
            quantity: 1,
            note: '',
            unitPrice: product.price, 
        };
        setSaleItems(prevItems => [...prevItems, newSaleItem]);
        setSearchTerm('');
        setSearchResults([]);
        setShowSearchResults(false);
        setSubmissionStatus(null);
        return;
    }

    if (defaultSizeStock === 0 && defaultSizeInfo) {
         alert(t('posForm.productOutOfStockWithSize', { productTitle: product.title, sizeName: defaultSizeName }));
         return;
    }

    const existingItemIndex = saleItems.findIndex(item => item.product?.id === product.id && item.selectedSize === defaultSizeName);
    
    if (existingItemIndex > -1) {
        const existingItem = saleItems[existingItemIndex];
        const actualProductSizeStock = product.sizes.find(s => s.size === defaultSizeName)?.stock ?? 0;

        if(existingItem.quantity < actualProductSizeStock) { 
            updateSaleItem(existingItemIndex, { ...existingItem, quantity: existingItem.quantity + 1 });
        } else {
            alert(t('posForm.maxStockReached', { stockCount: actualProductSizeStock, productTitle: product.title, sizeInfo: defaultSizeName ? ` (Size: ${defaultSizeName})` : '' }));
        }
    } else {
        if (defaultSizeStock > 0) {
            const newSaleItem: SaleItem = {
              id: uuidv4(), 
              product, 
              title: product.title, // Explicitly set title
              code: product.code,   // Explicitly set code
              selectedSize: defaultSizeName,
              quantity: 1,
              note: '',
              unitPrice: product.price, 
            };
            setSaleItems(prevItems => [...prevItems, newSaleItem]);
        } else {
             alert(t('posForm.productOutOfStockWithSize', { productTitle: product.title, sizeName: defaultSizeName }));
             return;
        }
    }
    setSearchTerm(''); 
    setSearchResults([]); 
    setShowSearchResults(false); 
    setSubmissionStatus(null); 
  };

  const handleSaveManualProduct = (manualProductData: { title: string; code: string; price: number; quantity: number; selectedSize: string; manufacturerId?: string; manufacturerName?: string; }) => {
    const newSaleItem: SaleItem = {
      id: uuidv4(), 
      isManual: true,
      title: manualProductData.title, 
      code: manualProductData.code, 
      manualTitle: manualProductData.title,
      manualCode: manualProductData.code,
      manualPrice: manualProductData.price,
      manualQuantity: manualProductData.quantity,
      manualSelectedSize: manualProductData.selectedSize,
      manualManufacturerId: manualProductData.manufacturerId,
      manualManufacturerName: manualProductData.manufacturerName,
      selectedSize: manualProductData.selectedSize || 'N/A', 
      quantity: manualProductData.quantity,
      note: '',
      unitPrice: manualProductData.price,
    };
    setSaleItems(prevItems => [...prevItems, newSaleItem]);
    setIsManualProductModalOpen(false);
    setSubmissionStatus(null);
  };

  const updateSaleItem = (index: number, updatedItem: SaleItem) => {
    setSaleItems(prevItems => prevItems.map((item, i) => (i === index ? updatedItem : item)));
  };

  const removeSaleItem = (index: number) => {
    setSaleItems(prevItems => prevItems.filter((_, i) => i !== index));
  };

  const saleItemsWithFinalPrice: SaleItemWithFinalPrice[] = useMemo(() => {
    return saleItems.map(item => {
      const basePrice = item.isManual ? item.manualPrice! : (item.unitPrice !== undefined ? item.unitPrice : item.product!.price);
      const quantity = item.isManual ? item.manualQuantity! : item.quantity;
      return {
        ...item,
        finalPrice: basePrice * quantity,
      };
    });
  }, [saleItems]);

  const totalAmount = useMemo(() => {
    const subtotal = saleItemsWithFinalPrice.reduce((sum, item) => sum + item.finalPrice, 0);
    return subtotal - discount;
  }, [saleItemsWithFinalPrice, discount]);

  const handleSubmitSale = async (discount: number) => {
    if (saleItems.length === 0) {
      setSubmissionStatus({ type: 'error', message: t('posForm.emptySaleError') });
      return;
    }
    
    setIsSubmitting(true); 
    setSubmissionStatus(null); 
    
    try {
      await productService.submitSaleToHistory(saleItems, totalAmount, paymentMethod, discount);
      
      setSubmissionStatus({ type: 'success', message: t('posForm.saleSuccessMessage') });
      setSaleItems([]);
      setSearchTerm('');
      setShowSearchResults(false);
      setSelectedCategoryId(ALL_CATEGORIES_ID);
      setPaymentMethod(PAYMENT_METHODS[0]);
      setTimeout(() => setSubmissionStatus(null), 5000);

    } catch (error) {
      console.error("Error submitting sale:", error);
      const errorMessage = error instanceof Error ? error.message : t('posForm.saleErrorMessage');
      setSubmissionStatus({ type: 'error', message: errorMessage });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClearSale = () => {
    if (saleItems.length === 0 && searchTerm === '' && selectedCategoryId === ALL_CATEGORIES_ID) return; 

    const confirmClear = window.confirm(t('posForm.confirmClearSale'));
    if (confirmClear) {
      setSaleItems([]);
      setSearchTerm('');
      setSelectedCategoryId(ALL_CATEGORIES_ID);
      setPaymentMethod(PAYMENT_METHODS[0]);
      setSearchResults([]);
      setShowSearchResults(false);
      setSubmissionStatus(null);
    }
  };

  const categoryOptions = useMemo(() => {
    return [
      { value: ALL_CATEGORIES_ID, label: t('posForm.allCategoriesOption') },
      ...categories.map(cat => ({ value: cat.id, label: cat.name }))
    ];
  }, [categories, t]);

  const manufacturerOptions = useMemo(() => {
    return [
      { value: ALL_MANUFACTURERS_ID, label: t('posForm.allManufacturersOption') },
      ...manufacturers.map(man => ({ value: man.id, label: man.name }))
    ];
  }, [manufacturers, t]);

  return (
    <div className="bg-white p-6 sm:p-8 rounded-xl shadow-xl space-y-6"> 
      {submissionStatus && submissionStatus.type === 'error' && (
        <div className="bg-red-100 text-red-700 p-4 rounded-md text-sm mb-4" role="alert">
          {submissionStatus.message}
        </div>
      )}
      {submissionStatus && submissionStatus.type === 'success' && (
        <SuccessAnimation
          message={submissionStatus.message}
          onAnimationComplete={() => setSubmissionStatus(null)}
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        {isLoadingCategories ? (
            <p className="text-sm text-gray-500 md:col-span-1">{t('common.loading')} {t('common.category', {count: 2}).toLowerCase()}...</p>
        ) : categoryError ? (
            <p className="text-sm text-red-500 md:col-span-1">{categoryError}</p>
        ) : (
            <Select
              label={t('posForm.filterByCategoryLabel')}
              value={selectedCategoryId}
              onChange={(e) => {
                setSelectedCategoryId(e.target.value);
                setSubmissionStatus(null); 
              }}
              options={categoryOptions}
              containerClassName="md:col-span-1"
              aria-label={t('posForm.filterByCategoryLabel')}
              disabled={categories.length === 0}
            />
        )}
        {isLoadingManufacturers ? (
            <p className="text-sm text-gray-500 md:col-span-1">{t('common.loading')} {t('common.manufacturer', {count: 2}).toLowerCase()}...</p>
        ) : manufacturerError ? (
            <p className="text-sm text-red-500 md:col-span-1">{manufacturerError}</p>
        ) : (
            <Select
              label={t('posForm.filterByManufacturerLabel')}
              value={selectedManufacturerId}
              onChange={(e) => {
                setSelectedManufacturerId(e.target.value);
                setSubmissionStatus(null); 
              }}
              options={manufacturerOptions}
              containerClassName="md:col-span-1"
              aria-label={t('posForm.filterByManufacturerLabel')}
              disabled={manufacturers.length === 0}
            />
        )}
        <div className="relative md:col-span-2">
          <Input
            label={t('posForm.searchProductLabel')}
            type="text"
            placeholder={t('posForm.searchProductPlaceholder')}
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              if (e.target.value.trim() === '') setShowSearchResults(false);
              setSubmissionStatus(null); 
            }}
            onFocus={() => searchTerm.trim() && searchResults.length > 0 && setShowSearchResults(true)}
            className="pr-10"
            aria-label={t('posForm.searchProductLabel')}
          />
          <FiSearch className="absolute right-3 top-9 h-5 w-5 text-gray-400 pointer-events-none" />
          {isLoadingSearch && !submissionStatus && <p className="text-xs text-gray-500 mt-1" aria-live="polite">{t('posForm.searching')}</p>}
          {showSearchResults && (
            <div 
              className="absolute z-10 w-full bg-white border border-gray-300 rounded-md shadow-lg mt-1 max-h-60 overflow-y-auto"
              onMouseLeave={() => setShowSearchResults(false)}
            >
              {searchResults.length > 0 ? (
                <ul>
                  {searchResults.map(product => (
                    <li
                      key={product.id}
                      className={`p-3 hover:bg-indigo-50 cursor-pointer text-sm flex items-center ${(product.totalStock ?? 0) === 0 ? 'text-gray-400 opacity-70 cursor-not-allowed' : 'text-gray-700'}`}
                      onClick={() => (product.totalStock ?? 0) > 0 && addProductToSale(product)}
                      onKeyDown={(e) => (product.totalStock ?? 0) > 0 && e.key === 'Enter' && addProductToSale(product)}
                      title={(product.totalStock ?? 0) === 0 ? t('posForm.outOfStockTooltip', {productTitle: product.title}) : t('posForm.productTitleTooltip', {productTitle: product.title, manufacturerName: product.manufacturerName || 'N/A'})}
                      tabIndex={(product.totalStock ?? 0) > 0 ? 0 : -1}
                      role="option"
                      aria-selected="false" 
                      aria-disabled={(product.totalStock ?? 0) === 0}
                    >
                      <img 
                        src={product.image} 
                        alt={product.title} 
                        className="w-10 h-10 object-cover rounded-md mr-3 flex-shrink-0" 
                        onError={(e) => (e.currentTarget.src = 'https://via.placeholder.com/40?text=No+Img')}
                      />
                      <div className="flex-grow">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="font-medium">{product.title}</p>
                                <p className="text-xs text-gray-500">{product.code} - {product.manufacturerName || 'N/A'}</p>
                                <p className="text-xs text-gray-500">{t('common.category')}: {product.categoryName || 'N/A'} - {t('posForm.stockInfo', { stockCount: product.totalStock ?? 0 })}</p>
                            </div>
                            {(product.totalStock ?? 0) > 0 && <FiPlus className="text-indigo-500 h-5 w-5 ml-2 flex-shrink-0"/> }
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                 searchTerm.trim().length > 1 && !isLoadingSearch && (
                   <p className="p-3 text-sm text-gray-500">{t('posForm.noProductsFoundFor', {searchTerm: searchTerm})}</p>
                 )
              )}
            </div>
          )}
        </div>
        <Button 
            onClick={() => setIsManualProductModalOpen(true)} 
            variant="secondary" 
            className="ml-4"
            leftIcon={<FiPlus />}
        >
            {t('posForm.addManualProduct')}
        </Button>
      </div>

      {saleItems.length > 0 && (
        <div className="mt-6 flow-root">
          <div className="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
            <div className="inline-block min-w-full py-2 align-middle sm:px-6 lg:px-8">
              <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 sm:rounded-lg">
                <table className="min-w-full divide-y divide-gray-300" aria-label={t('posForm.tableHeaderProductName')}> 
                  <thead className="bg-gray-50">
                    <tr>
                      <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 sm:pl-6">{t('posForm.tableHeaderProductName')}</th>
                      <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">{t('posForm.tableHeaderImage')}</th>
                      <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">{t('posForm.tableHeaderCode')}</th>
                      <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">{t('posForm.tableHeaderSize')}</th>
                      <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">{t('common.manufacturer')}</th>
                      <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">{t('posForm.tableHeaderQuantity')}</th>
                      <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">{t('posForm.tableHeaderUnitPrice')}</th>
                      <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">{t('posForm.tableHeaderFinalPrice')}</th>
                      <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">{t('posForm.tableHeaderNote')}</th>
                      <th scope="col" className="relative py-3.5 pl-3 pr-4 sm:pr-6 text-center text-sm font-semibold text-gray-900">{t('posForm.tableHeaderActions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {saleItems.map((item, index) => (
                      <SaleItemRow
                        key={item.id} 
                        item={item}
                        index={index}
                        onUpdateItem={updateSaleItem}
                        onRemoveItem={removeSaleItem}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
      {saleItems.length === 0 && (
        <p className="text-center text-gray-500 py-8 border-2 border-dashed border-gray-300 rounded-md mt-6">
          {t('posForm.noProductsAdded')}
        </p>
      )}

      <div className="mt-6 pt-6 border-t border-gray-200">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <Select
            label={t('posForm.paymentMethodLabel')}
            value={paymentMethod}
            onChange={(e) => {
              setPaymentMethod(e.target.value as PaymentMethod);
              setSubmissionStatus(null); 
            }}
            options={PAYMENT_METHODS} 
            containerClassName="w-full sm:w-auto sm:min-w-[200px]"
            aria-label={t('posForm.paymentMethodLabel')}
          />
          <div className="text-right w-full sm:w-auto space-y-2">
            <div className="flex items-center justify-end space-x-2" style={{ display: 'block !important', visibility: 'visible !important' }}>
              <p className="text-lg font-medium text-gray-600">{t('posForm.discountLabel')}</p>
              <Input
                type="number"
                value={discount}
                onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                className="w-24"
                placeholder="0.00"
              />
            </div>
            <p className="text-xl font-semibold text-gray-800" aria-live="polite">
              {t('posForm.totalLabel')}: <span className="text-indigo-600">€{totalAmount.toFixed(2)}</span>
            </p>
            <div className="flex flex-col sm:flex-row sm:justify-end gap-3">
              <Button
                onClick={handleClearSale}
                disabled={saleItems.length === 0 && searchTerm === '' && selectedCategoryId === ALL_CATEGORIES_ID}
                variant="secondary"
                size="lg"
                className="w-full sm:w-auto"
                aria-label={t('posForm.clearSaleButton')}
              >
                {t('posForm.clearSaleButton')}
              </Button>
              <Button
                onClick={() => handleSubmitSale(discount)}
                disabled={saleItems.length === 0 || isSubmitting}
                variant="primary"
                size="lg"
                className="w-full sm:w-auto"
                aria-label={t('posForm.submitSaleButton')}
              >
                {isSubmitting ? t('posForm.processingButton') : t('posForm.submitSaleButton')}
              </Button>
            </div>
          </div>
        </div>
      </div>
      {isManualProductModalOpen && (
        <ManualProductModal
          isOpen={isManualProductModalOpen}
          onClose={() => setIsManualProductModalOpen(false)}
          onSave={handleSaveManualProduct}
          manufacturers={manufacturers}
        />
      )}
    </div>
  );
};
