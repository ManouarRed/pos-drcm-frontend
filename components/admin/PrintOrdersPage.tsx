
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { SubmittedSale, SaleItemRecord, Manufacturer } from '../../types';
import { productService } from '../../services/productService';
import { useLanguage } from '../../contexts/LanguageContext';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { Select } from '../common/Select';
import { FullScreenLoader } from '../common/FullScreenLoader';

export const PrintOrdersPage: React.FC = () => {
  const { t } = useLanguage();
  const [sales, setSales] = useState<SubmittedSale[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [filterDateFrom, setFilterDateFrom] = useState<string>('');
  const [filterDateTo, setFilterDateTo] = useState<string>('');
  const [filterManufacturer, setFilterManufacturer] = useState<string>('');
  const [predefinedFilter, setPredefinedFilter] = useState<string>('');

  const handlePredefinedFilterChange = (value: string) => {
    setPredefinedFilter(value);
    const today = new Date();
    let fromDate = '';
    let toDate = '';

    const formatDate = (date: Date) => date.toISOString().split('T')[0];

    switch (value) {
      case 'today':
        fromDate = formatDate(today);
        toDate = formatDate(today);
        break;
      case '24hours':
        const yesterday = new Date(today);
        yesterday.setDate(today.getDate() - 1);
        fromDate = formatDate(yesterday);
        toDate = formatDate(today);
        break;
      case 'week':
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay()); // Sunday
        fromDate = formatDate(startOfWeek);
        toDate = formatDate(today);
        break;
      case 'month':
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        fromDate = formatDate(startOfMonth);
        toDate = formatDate(today);
        break;
      case 'year':
        const startOfYear = new Date(today.getFullYear(), 0, 1);
        fromDate = formatDate(startOfYear);
        toDate = formatDate(today);
        break;
      case 'all':
        // No date filters applied
        break;
      default:
        break;
    }
    setFilterDateFrom(fromDate);
    setFilterDateTo(toDate);
  };

  const loadSales = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const fetchedSales = await productService.fetchSubmittedSales();
      setSales(fetchedSales);
    } catch (err) {
      console.error("Failed to load sales history:", err);
      setError(t('errors.failedToLoadData', { entity: t('adminPage.tabSalesHistory').toLowerCase() }));
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadSales();
  }, [loadSales]);

  const uniqueManufacturers = useMemo(() => {
    const manufacturersMap = new Map<string, string>(); // Map<id, name>
    sales.forEach(sale => {
        sale.items.forEach(item => {
            if (item.manufacturerId) {
                // Prioritize adding/updating with a valid name
                if (item.manufacturerName && item.manufacturerName.trim() !== '') {
                    manufacturersMap.set(item.manufacturerId, item.manufacturerName);
                } else if (!manufacturersMap.has(item.manufacturerId)) {
                    // Add with a placeholder name if no name has been found for this ID yet
                    manufacturersMap.set(item.manufacturerId, 'Unnamed Manufacturer');
                }
            }
        });
    });
    return Array.from(manufacturersMap, ([id, name]) => ({ id, name }));
  }, [sales, t]);

  const filteredAndProcessedItems = useMemo(() => {
    const items: SaleItemRecord[] = [];
    console.log('DEBUG: filterManufacturer (selected in UI):', filterManufacturer);
    sales.forEach(sale => {
      const saleDate = new Date(sale.submissionDate);
      let inDateRange = true;
      if (filterDateFrom && saleDate < new Date(filterDateFrom)) {
        inDateRange = false;
      }
      if (filterDateTo) {
        const toDate = new Date(filterDateTo);
        toDate.setHours(23, 59, 59, 999);
        if (saleDate > toDate) {
          inDateRange = false;
        }
      }

      if (inDateRange) {
        sale.items.forEach(item => {
          const matchesManufacturer = !filterManufacturer || (item.manufacturerId === filterManufacturer);
          console.log(`DEBUG: Item: ${item.title}, Item Manufacturer ID: ${item.manufacturerId}, Matches Filter: ${matchesManufacturer}`);
          if (matchesManufacturer) {
            items.push(item);
          }
        });
      }
    });

    return items.sort((a, b) => a.title.localeCompare(b.title));
  }, [sales, filterDateFrom, filterDateTo, filterManufacturer]);

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) {
    return <FullScreenLoader />;
  }

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <h2 className="text-2xl font-semibold text-gray-800">{t('adminPage.printOrders')}</h2>
        {error && <p className="text-red-500">{error}</p>}
        <div className="p-4 bg-gray-50 rounded-lg shadow-sm border border-gray-200 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-6 gap-4 mb-4">
            <div
              className={`p-4 rounded-lg shadow cursor-pointer transition-all duration-200 ease-in-out transform hover:scale-105 ${predefinedFilter === 'today' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700'}`}
              onClick={() => handlePredefinedFilterChange('today')}
            >
              <p className="text-sm font-medium">{t('common.today')}</p>
            </div>
            <div
              className={`p-4 rounded-lg shadow cursor-pointer transition-all duration-200 ease-in-out transform hover:scale-105 ${predefinedFilter === '24hours' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700'}`}
              onClick={() => handlePredefinedFilterChange('24hours')}
            >
              <p className="text-sm font-medium">{t('common.last24Hours')}</p>
            </div>
            <div
              className={`p-4 rounded-lg shadow cursor-pointer transition-all duration-200 ease-in-out transform hover:scale-105 ${predefinedFilter === 'week' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700'}`}
              onClick={() => handlePredefinedFilterChange('week')}
            >
              <p className="text-sm font-medium">{t('common.thisWeek')}</p>
            </div>
            <div
              className={`p-4 rounded-lg shadow cursor-pointer transition-all duration-200 ease-in-out transform hover:scale-105 ${predefinedFilter === 'month' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700'}`}
              onClick={() => handlePredefinedFilterChange('month')}
            >
              <p className="text-sm font-medium">{t('common.thisMonth')}</p>
            </div>
            <div
              className={`p-4 rounded-lg shadow cursor-pointer transition-all duration-200 ease-in-out transform hover:scale-105 ${predefinedFilter === 'year' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700'}`}
              onClick={() => handlePredefinedFilterChange('year')}
            >
              <p className="text-sm font-medium">{t('common.thisYear')}</p>
            </div>
            <div
              className={`p-4 rounded-lg shadow cursor-pointer transition-all duration-200 ease-in-out transform hover:scale-105 ${predefinedFilter === 'all' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700'}`}
              onClick={() => handlePredefinedFilterChange('all')}
            >
              <p className="text-sm font-medium">{t('common.allTime')}</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <Input
              label={t('common.dateFrom')}
              type="date"
              value={filterDateFrom}
              onChange={(e) => {
                setFilterDateFrom(e.target.value);
                setPredefinedFilter(''); // Clear predefined filter if manual date is set
              }}
            />
            <Input
              label={t('common.dateTo')}
              type="date"
              value={filterDateTo}
              onChange={(e) => {
                setFilterDateTo(e.target.value);
                setPredefinedFilter(''); // Clear predefined filter if manual date is set
              }}
            />
            <Select
              label={t('common.manufacturer')}
              value={filterManufacturer}
              onChange={(e) => setFilterManufacturer(e.target.value)}
              options={[ 
                { value: '', label: t('placeholders.selectManufacturer') },
                { value: '', label: t('common.allManufacturers') },
                ...uniqueManufacturers.map(m => ({ value: m.id || '', label: m.name || 'Unnamed' }))
              ]}
            />
          </div>
          <div className="mt-4">
            <Button onClick={handlePrint} disabled={filteredAndProcessedItems.length === 0}>
              {t('common.print')}
            </Button>
          </div>
        </div>
      </div>

      <div className="print-only-content">
          <>
            <h3 className="text-xl font-bold text-center mb-4">
              {t('adminPage.orderFor', { manufacturerName: uniqueManufacturers.find(m => m.id === filterManufacturer)?.name || t('common.allManufacturers') })}
            </h3>
            <p className="text-center mb-4">
              {t('common.dateRange', { startDate: filterDateFrom || t('common.start'), endDate: filterDateTo || t('common.end') })}
            </p>
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-200">
                  <th className="border p-2 text-left">{t('common.image')}</th>
                  <th className="border p-2 text-left">{t('common.product')}</th>
                  <th className="border p-2 text-left">{t('common.size')}</th>
                  <th className="border p-2 text-right">{t('common.quantity')}</th>
                </tr>
              </thead>
              <tbody>
                {filteredAndProcessedItems.map((item, index) => {
                  console.log(`DEBUG: Item ${item.title} image:`, item.image);
                  return (
                  <tr key={index}>
                    <td className="border p-2"> 
                      {item.image && <img src={item.image} alt={item.title} className="max-w-[60px] h-auto !important" />}
                    </td>
                    <td className="border p-2">{item.title} ({item.code})</td>
                    <td className="border p-2">{item.selectedSize}</td>
                    <td className="border p-2 text-right">{item.quantity}</td>
                  </tr>
                )})}              </tbody>
            </table>
          </>
      </div>

    </div>
  );
};

const handleClearFilters = () => {
    setFilterDateFrom('');
    setFilterDateTo('');
    setFilterManufacturer('');
    setPredefinedFilter('');
  };
