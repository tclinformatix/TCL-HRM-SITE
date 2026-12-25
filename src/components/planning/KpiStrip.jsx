'use client';

import React from 'react';
import CoreKpiStrip from '@/core/components/ui/KpiStrip';
import { resolveEntityRoute } from './planningRoutes';

const KpiStrip = (props) => <CoreKpiStrip {...props} resolveRoute={resolveEntityRoute} />;

export default KpiStrip;
