'use client';

import React from 'react';
import {
  SharedBrandAssetUploadGrid,
  GROUP_BRAND_ASSET_SPECS,
} from '@/components/business-company/BrandAssets';

export default function BrandAssetUploadGrid(props) {
  return <SharedBrandAssetUploadGrid specs={GROUP_BRAND_ASSET_SPECS} {...props} />;
}
