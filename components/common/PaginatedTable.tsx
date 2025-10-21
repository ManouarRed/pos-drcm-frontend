import React, { useState } from 'react';
import { Button } from './Button';
import { useLanguage } from '../../contexts/LanguageContext';

interface PaginatedTableProps {
  title: string;
  data: any[];
  columns: { header: string, accessor: string, isCurrency?: boolean, isPercentage?: boolean }[];
  itemsPerPage?: number;
}

export const PaginatedTable: React.FC<PaginatedTableProps> = ({ title, data, columns, itemsPerPage = 5 }) => {
  const { t } = useLanguage();
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.ceil(data.length / itemsPerPage);
  const paginatedData = data.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleNextPage = () => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages));
  };

  const handlePrevPage = () => {
    setCurrentPage(prev => Math.max(prev - 1, 1));
  };

  return (
    <div className="bg-white p-4 sm:p-6 rounded-lg shadow-lg border border-gray-200">
      <h3 className="text-lg font-semibold text-gray-700 mb-4">{title}</h3>
      {data.length === 0 ? <p className="text-sm text-gray-500">{t('placeholders.noData')}</p> : (
        <>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  {columns.map(col => (
                    <th key={col.accessor} className="py-2 px-3 text-left font-medium text-gray-600">{col.header}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {paginatedData.map((row, rowIndex) => (
                  <tr key={rowIndex} className="hover:bg-gray-50">
                    {columns.map(col => (
                      <td key={col.accessor} className="py-2 px-3 text-gray-700">
                        {col.isCurrency ? `€${Number(row[col.accessor]).toFixed(2)}` :
                         col.isPercentage ? row[col.accessor] :
                         row[col.accessor]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="mt-4 flex justify-between items-center">
              <Button onClick={handlePrevPage} disabled={currentPage === 1} variant="secondary">{t('common.previous')}</Button>
              <span className="text-sm text-gray-700">{t('common.pageInfo', { currentPage, totalPages })}</span>
              <Button onClick={handleNextPage} disabled={currentPage === totalPages} variant="secondary">{t('common.next')}</Button>
            </div>
          )}
        </>
      )}
    </div>
  );
};