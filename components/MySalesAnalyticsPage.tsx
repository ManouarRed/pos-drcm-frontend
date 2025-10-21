import { FullScreenLoader } from './common/FullScreenLoader';
import { PaginatedTable } from './common/PaginatedTable';

interface MySalesAnalyticsPageProps {
  currentUser: User;
}

interface MetricCardProps {
  title: string;
  value: string | number;
  isCurrency?: boolean;
  comparisonValue?: number; // Value from previous period for comparison
  comparisonLabel?: string; // e.g., 'vs. previous month'
}

const MetricCard: React.FC<MetricCardProps> = ({ title, value, isCurrency, comparisonValue, comparisonLabel }) => {
  const diff = typeof value === 'number' && comparisonValue !== undefined ? value - comparisonValue : undefined;
  const percentageDiff = diff !== undefined && comparisonValue !== undefined && comparisonValue !== 0
    ? (diff / comparisonValue) * 100
    : undefined;

  return (
    <div className="bg-white p-4 sm:p-6 rounded-lg shadow-lg border border-gray-200">
      <h3 className="text-sm sm:text-base font-medium text-gray-500 truncate">{title}</h3>
      <p className="mt-1 text-2xl sm:text-3xl font-semibold text-indigo-600">
        {isCurrency ? `€${Number(value).toFixed(2)}` : value}
      </p>
      {percentageDiff !== undefined && comparisonLabel && (
        <p className={`mt-1 text-xs ${percentageDiff >= 0 ? 'text-green-500' : 'text-red-500'}`}>
          {percentageDiff >= 0 ? '▲' : '▼'} {Math.abs(percentageDiff).toFixed(1)}% {comparisonLabel}
        </p>
      )}
    </div>
  );
};

interface AnalyticsData {
  totalRevenue: number;
  totalSalesCount: number;
  totalItemsSold: number;
  averageSaleValue: number;
  topProductsByQuantity: { id: string, title: string, code: string, quantity: number }[];
  topProductsByRevenue: { id: string, title: string, code: string, revenue: number }[];
  revenueByCategory: { categoryName: string, revenue: number }[];
  revenueByManufacturer: { manufacturerName: string, revenue: number }[];
  paymentMethodDistribution: { method: string, count: number, percentage: string }[];
  dailySales: { date: string, salesCount: number, totalRevenue: number }[];
}

const initialAnalyticsData: AnalyticsData = {
  totalRevenue: 0,
  totalSalesCount: 0,
  totalItemsSold: 0,
  averageSaleValue: 0,
  topProductsByQuantity: [],
  topProductsByRevenue: [],
  revenueByCategory: [],
  revenueByManufacturer: [],
  paymentMethodDistribution: [],
  dailySales: [],
};

export const MySalesAnalyticsPage: React.FC<MySalesAnalyticsPageProps> = ({ currentUser }) => {
  const { t } = useLanguage();
  const [sales, setSales] = useState<SubmittedSale[]>([]);
  const [products, setProducts] = useState<Product[]>([]); 
  const [categories, setCategories] = useState<Category[]>([]);
  const [manufacturers, setManufacturers] = useState<Manufacturer[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        // Fetch sales for the current user (backend handles filtering by user_id)
        const [fetchedSales, fetchedProductDetails, fetchedCategoriesResponse, fetchedManufacturers] = await Promise.all([
          productService.fetchSubmittedSales(),
          productService.fetchProductsForReporting(), 
          productService.fetchCategories(),
          productService.fetchManufacturers(),
        ]);
        setSales(fetchedSales);
        setProducts(fetchedProductDetails); 
        setCategories(fetchedCategoriesResponse.items);
        setManufacturers(fetchedManufacturers);
      } catch (err) {
        console.error("Error loading analytics data:", err);
        setError(t('errors.failedToLoadData', { entity: t('mySalesAnalytics.title').toLowerCase() }));
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, [t]);

  // Filter sales by current user (redundant if backend filters, but good for safety)
  const filteredSales = useMemo(() => {
    let salesToFilter = sales.filter(sale => sale.submitted_by_username === currentUser.username);
    if (startDate) {
        const start = new Date(startDate);
        salesToFilter = salesToFilter.filter(sale => new Date(sale.submissionDate) >= start);
    }
    if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999); // Set to end of day
        salesToFilter = salesToFilter.filter(sale => new Date(sale.submissionDate) <= end);
    }
    return salesToFilter;
  }, [sales, currentUser.username, startDate, endDate]);

  const previousPeriodFilteredSales = useMemo(() => {
    if (!startDate && !endDate) return []; // No comparison if no date range is set

    let prevStartDate: Date | null = null;
    let prevEndDate: Date | null = null;

    if (startDate && endDate) {
      const currentStart = new Date(startDate);
      const currentEnd = new Date(endDate);
      const timeDiff = currentEnd.getTime() - currentStart.getTime();

      prevEndDate = new Date(currentStart.getTime() - (24 * 60 * 60 * 1000)); // Day before current start
      prevStartDate = new Date(prevEndDate.getTime() - timeDiff);
    } else if (startDate) {
      const currentStart = new Date(startDate);
      prevEndDate = new Date(currentStart.getTime() - (24 * 60 * 60 * 1000));
      prevStartDate = prevEndDate; // For single day, previous is also a single day
    } else if (endDate) {
      const currentEnd = new Date(endDate);
      prevEndDate = new Date(currentEnd.getTime() - (24 * 60 * 60 * 1000));
      // If only end date, assume previous period is also a single day ending before current end
      prevStartDate = prevEndDate;
    }

    if (!prevStartDate || !prevEndDate) return [];

    let salesToFilter = sales.filter(sale => sale.submitted_by_username === currentUser.username);
    salesToFilter = salesToFilter.filter(sale => {
      const saleDate = new Date(sale.submissionDate);
      return saleDate >= prevStartDate! && saleDate <= prevEndDate!;
    });

    return salesToFilter;
  }, [sales, currentUser.username, startDate, endDate]);

  const analyticsData = useMemo((): AnalyticsData => {
    if (!filteredSales.length && !previousPeriodFilteredSales.length) return initialAnalyticsData;

    const data: AnalyticsData = { ...initialAnalyticsData, topProductsByQuantity: [], topProductsByRevenue: [], revenueByCategory: [], revenueByManufacturer: [], paymentMethodDistribution: [], dailySales: [] };

    // Calculate current period analytics
    data.totalSalesCount = filteredSales.length;
    data.totalRevenue = filteredSales.reduce((sum, sale) => sum + sale.totalAmount, 0);
    data.totalItemsSold = filteredSales.reduce((sum, sale) => sum + sale.items.reduce((itemSum, item) => itemSum + item.quantity, 0), 0);
    data.averageSaleValue = data.totalSalesCount > 0 ? data.totalRevenue / data.totalSalesCount : 0;

    // Calculate previous period analytics
    const previousPeriodTotalRevenue = previousPeriodFilteredSales.reduce((sum, sale) => sum + sale.totalAmount, 0);
    const previousPeriodTotalSalesCount = previousPeriodFilteredSales.length;
    const previousPeriodTotalItemsSold = previousPeriodFilteredSales.reduce((sum, sale) => sum + sale.items.reduce((itemSum, item) => itemSum + item.quantity, 0), 0);

    // Populate productSaleDetails, categoryRevenue, manufacturerRevenue, paymentMethodsCount, dailySalesMap
    const productSaleDetails: Record<string, { quantity: number, revenue: number, productDetails?: Product }> = {};
    const categoryRevenue: Record<string, number> = {};
    const manufacturerRevenue: Record<string, number> = {};
    const paymentMethodsCount: Record<string, number> = {};
    const dailySalesMap: Record<string, { salesCount: number, totalRevenue: number }> = {};

    for (const sale of filteredSales) {
      // ... (existing logic for populating productSaleDetails, categoryRevenue, etc.)
      const saleDay = (sale.submissionDate && typeof sale.submissionDate === 'string') 
                      ? sale.submissionDate.split('T')[0] 
                      : 'UnknownDate';

      if (!dailySalesMap[saleDay]) {
        dailySalesMap[saleDay] = { salesCount: 0, totalRevenue: 0 };
      }
      dailySalesMap[saleDay].salesCount++;
      dailySalesMap[saleDay].totalRevenue += sale.totalAmount;

      paymentMethodsCount[sale.paymentMethod] = (paymentMethodsCount[sale.paymentMethod] || 0) + 1;

      for (const item of sale.items) {
        console.log("DEBUG: Analytics processing item:", item); // <--- NEW LOGGING
        const currentProductId = item.isManual ? `MANUAL_PRODUCT_${item.manualTitle || 'UNKNOWN'}_${item.manualCode || 'UNKNOWN'}` : item.productId;

        if (!productSaleDetails[currentProductId]) {
          productSaleDetails[currentProductId] = {
            quantity: 0,
            revenue: 0,
            productDetails: item.isManual ? {
              id: currentProductId,
              title: item.manualTitle || 'N/A',
              code: item.manualCode || 'N/A',
              price: item.manualPrice || 0,
              categoryName: 'Manual', // Default category for manual products
              manufacturerName: item.manualManufacturerName || 'N/A',
              categoryId: 'MANUAL_CATEGORY', // Consistent ID for manual category
              manufacturerId: item.manualManufacturerId || 'MANUAL_MANUFACTURER', // Consistent ID for manual manufacturer
              image: '',
              fullSizeImage: '',
              sizes: [],
              totalStock: 0,
              isVisible: true,
            } : products.find(p => p.id === item.productId) || {
              id: item.productId || 'N/A',
              title: item.title || 'N/A',
              code: item.code || 'N/A',
              price: item.unitPrice || 0,
              categoryName: 'N/A',
              manufacturerName: 'N/A',
              categoryId: 'N/A',
              manufacturerId: 'N/A',
              image: '',
              fullSizeImage: '',
              sizes: [],
              totalStock: 0,
              isVisible: false,
            }
          };
        }
        productSaleDetails[currentProductId].quantity += item.quantity;
        productSaleDetails[currentProductId].revenue += item.finalPrice;

        const productDetail = productSaleDetails[currentProductId].productDetails;
        if (productDetail) {
          // For manual products, use their manual category/manufacturer info if available
          const categoryIdForRevenue = item.isManual && item.manualManufacturerId ? item.manualManufacturerId : productDetail.categoryId;
          const manufacturerIdForRevenue = item.isManual && item.manualManufacturerId ? item.manualManufacturerId : productDetail.manufacturerId;

          categoryRevenue[categoryIdForRevenue] = (categoryRevenue[categoryIdForRevenue] || 0) + item.finalPrice;
          manufacturerRevenue[manufacturerIdForRevenue] = (manufacturerRevenue[manufacturerIdForRevenue] || 0) + item.finalPrice;
        }
      }
    }

    data.averageSaleValue = data.totalSalesCount > 0 ? data.totalRevenue / data.totalSalesCount : 0;

    data.topProductsByQuantity = Object.entries(productSaleDetails)
      .sort(([, a], [, b]) => b.quantity - a.quantity)
      .slice(0, 5)
      .map(([id, details]) => ({
        id,
        title: details.productDetails?.title || t('placeholders.noData'),
        code: details.productDetails?.code || '',
        quantity: details.quantity
      }));

    data.topProductsByRevenue = Object.entries(productSaleDetails)
      .sort(([, a], [, b]) => b.revenue - a.revenue)
      .slice(0, 5)
      .map(([id, details]) => ({
        id,
        title: details.productDetails?.title || t('placeholders.noData'),
        code: details.productDetails?.code || '',
        revenue: details.revenue
      }));
    
    data.revenueByCategory = Object.entries(categoryRevenue)
      .map(([catId, revenue]) => ({
        categoryName: categories.find(c => c.id === catId)?.name || catId,
        revenue
      }))
      .sort((a,b) => b.revenue - a.revenue);

    data.revenueByManufacturer = Object.entries(manufacturerRevenue)
      .map(([manId, revenue]) => ({
        manufacturerName: manufacturers.find(m => m.id === manId)?.name || manId,
        revenue
      }))
      .sort((a,b) => b.revenue - a.revenue);
    
    data.paymentMethodDistribution = PAYMENT_METHODS.map(method => {
      const count = paymentMethodsCount[method] || 0;
      return {
        method,
        count,
        percentage: data.totalSalesCount > 0 ? ((count / data.totalSalesCount) * 100).toFixed(1) + '%' : '0.0%'
      };
    });

    data.dailySales = Object.entries(dailySalesMap)
      .map(([date, details]) => ({ date, ...details }))
      .sort((a, b) => {
        if (a.date === 'UnknownDate') return 1; 
        if (b.date === 'UnknownDate') return -1;
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      }); 

    return data;
  }, [filteredSales, previousPeriodFilteredSales, products, categories, manufacturers, t]);

  return (
    <div className="space-y-6 sm:space-y-8">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <h2 className="text-2xl sm:text-3xl font-semibold text-gray-800">{t('mySalesAnalytics.title')}</h2>
            <div className="flex items-center gap-2">
                <label htmlFor="startDate-filter" className="text-sm font-medium text-gray-700">{t('common.dateFrom')}:</label>
                <Input
                    id="startDate-filter"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-48"
                />
            </div>
            <div className="flex items-center gap-2">
                <label htmlFor="endDate-filter" className="text-sm font-medium text-gray-700">{t('common.dateTo')}:</label>
                <Input
                    id="endDate-filter"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-48"
                />
            </div>
        </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <MetricCard title={t('analytics.totalRevenue')} value={analyticsData.totalRevenue} isCurrency />
        <MetricCard title={t('analytics.totalSales')} value={analyticsData.totalSalesCount} />
        <MetricCard title={t('analytics.totalItemsSold')} value={analyticsData.totalItemsSold} />
        <MetricCard title={t('analytics.averageSaleValue')} value={analyticsData.averageSaleValue} isCurrency />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PaginatedTable title={t('analytics.topProductsByQuantity')} data={analyticsData.topProductsByQuantity} columns={[
          { header: t('common.productTitle'), accessor: "title" },
          { header: t('common.code'), accessor: "code" },
          { header: t('analytics.quantitySold'), accessor: "quantity" },
        ]} />
        <PaginatedTable title={t('analytics.topProductsByRevenue')} data={analyticsData.topProductsByRevenue} columns={[
          { header: t('common.productTitle'), accessor: "title" },
          { header: t('common.code'), accessor: "code" },
          { header: t('common.revenue'), accessor: "revenue", isCurrency: true },
        ]} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
         <PaginatedTable title={t('analytics.revenueByCategory')} data={analyticsData.revenueByCategory} columns={[
          { header: t('common.category'), accessor: "categoryName" },
          { header: t('common.revenue'), accessor: "revenue", isCurrency: true },
        ]} />
        <PaginatedTable title={t('analytics.revenueByManufacturer')} data={analyticsData.revenueByManufacturer} columns={[
          { header: t('common.manufacturer'), accessor: "manufacturerName" },
          { header: t('common.revenue'), accessor: "revenue", isCurrency: true },
        ]} />
      </div>
       <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PaginatedTable title={t('analytics.paymentMethodDistribution')} data={analyticsData.paymentMethodDistribution} columns={[
          { header: t('common.paymentMethod'), accessor: "method" },
          { header: t('analytics.salesCount'), accessor: "count" },
          { header: t('common.percentage'), accessor: "percentage", isPercentage: true },
        ]} />
         <PaginatedTable title={t('analytics.dailySalesSummary')} data={analyticsData.dailySales} columns={[
            { header: t('common.date'), accessor: "date" },
            { header: t('analytics.salesCount'), accessor: "salesCount" },
            { header: t('analytics.totalRevenue'), accessor: "totalRevenue", isCurrency: true },
        ]} />
      </div>
    </div>
  );
};