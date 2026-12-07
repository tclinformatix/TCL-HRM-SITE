import { useMemo } from 'react';
import { StatusBadge, defineColumn, makeTextColumn } from '@/core';

export function useIntercompanyTableConfig() {
  const columns = useMemo(
    () => [
      makeTextColumn({ key: 'seller_name', label: 'Seller', width: 220 }),
      makeTextColumn({ key: 'buyer_name', label: 'Buyer', width: 220 }),
      makeTextColumn({
        key: 'seller_customer_name',
        label: 'Seller Customer',
        width: 200,
      }),
      makeTextColumn({
        key: 'buyer_vendor_name',
        label: 'Buyer Vendor',
        width: 200,
      }),
      defineColumn({
        key: 'order_count',
        label: 'Orders',
        align: 'center',
        width: 90,
      }),
      defineColumn({
        key: 'is_active',
        label: 'Status',
        align: 'center',
        width: 100,
        render: (v) => <StatusBadge value={v} />,
      }),
    ],
    []
  );

  return { columns };
}

export default useIntercompanyTableConfig;
