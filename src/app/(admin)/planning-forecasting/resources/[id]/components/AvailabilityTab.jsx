'use client'

import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AppButton,
  CrudTabTable,
  UniversalDatePicker,
  formatCeil3Decimals,
  formatDateText,
  shiftDate,
  showToast,
  todayDhaka,
} from '@/core'
import { resourceApi } from '../../utils/resourceApi'
import { RESOURCE_AVAILABILITY_TAB } from '../config/module.config'

export function normalizeAvailabilityRows(raw) {
  const availability = raw?.data ?? raw
  if (!availability) return []
  if (Array.isArray(availability)) return availability
  if (Array.isArray(availability.days)) return availability.days
  if (availability.availability && typeof availability.availability === 'object') {
    return Object.entries(availability.availability).map(([date, v]) => ({
      date,
      hours: Array.isArray(v) ? v[0] : v,
    }))
  }
  if (typeof availability === 'object') {
    return Object.entries(availability)
      .filter(([k]) => /\d{4}-\d{2}-\d{2}/.test(k))
      .map(([date, v]) => ({
        date,
        hours: Array.isArray(v) ? v[0] : v,
      }))
  }
  return []
}

export default function AvailabilityTab({ record, can = {} }) {
  const resourceId = record?.id
  const companyId = record?.company?.id ?? record?.company ?? ''
  const queryClient = useQueryClient()

  const defaultFrom = useMemo(() => todayDhaka(), [])
  const defaultTo = useMemo(() => shiftDate(defaultFrom, 13), [defaultFrom])

  const [draftFrom, setDraftFrom] = useState(defaultFrom)
  const [draftTo, setDraftTo] = useState(defaultTo)
  const [appliedRange, setAppliedRange] = useState({ from: defaultFrom, to: defaultTo })

  const { data: availUtils } = useQuery({
    queryKey: ['resource-availability-utils', companyId],
    queryFn: () => resourceApi.availabilityUtils(companyId),
    enabled: Boolean(companyId),
    staleTime: 5 * 60 * 1000,
  })

  const reasonChoice = useMemo(
    () => availUtils?.reason_choice || availUtils?.data?.reason_choice || {},
    [availUtils]
  )

  const refreshMutation = useMutation({
    mutationFn: () => resourceApi.refreshAvailability(resourceId),
    onSuccess: () => {
      showToast('Availability refreshed.', 'success')
      queryClient.invalidateQueries({ queryKey: [RESOURCE_AVAILABILITY_TAB.key, resourceId] })
    },
    onError: (err) => {
      showToast(err?.message || 'Failed to refresh availability.', 'danger')
    },
  })

  const columns = useMemo(
    () => [
      {
        key: 'date',
        label: 'Date',
        align: 'center',
        render: (v) => (
          <span className="font-monospace small text-dark">{v ? formatDateText(v) : '—'}</span>
        ),
      },
      {
        key: 'hours',
        label: 'Available Hours',
        align: 'end',
        render: (_, row) => {
          const val = row.hours != null ? row.hours : row.available_hours
          return (
            <span className="font-monospace text-dark">
              {val != null ? formatCeil3Decimals(val) : '—'}
            </span>
          )
        },
      },
      {
        key: 'reason',
        label: 'Reason',
        render: (_, row) => (
          <span className="text-muted small">
            {reasonChoice[row.reason] || row.reason || row.note || '—'}
          </span>
        ),
      },
    ],
    [reasonChoice]
  )

  const tabApi = useMemo(
    () => ({
      get: async ({ from, to } = {}) => {
        const res = await resourceApi.availability(resourceId, from, to)
        return normalizeAvailabilityRows(res)
      },
    }),
    [resourceId]
  )

  const handleLoadRange = () => {
    if (!draftFrom || !draftTo) {
      showToast('Select both From and To dates.', 'warning')
      return
    }
    if (appliedRange.from === draftFrom && appliedRange.to === draftTo) {
      queryClient.invalidateQueries({ queryKey: [RESOURCE_AVAILABILITY_TAB.key, resourceId] })
    } else {
      setAppliedRange({ from: draftFrom, to: draftTo })
    }
  }

  const extraFilters = (
    <div className="d-flex align-items-center flex-wrap gap-2">
      <div className="d-flex align-items-center gap-1">
        <span className="text-muted small">From</span>
        <UniversalDatePicker
          size="sm"
          type="date"
          value={draftFrom}
          onChange={(e) => setDraftFrom(e.target.value)}
          style={{ width: 140 }}
        />
      </div>
      <div className="d-flex align-items-center gap-1">
        <span className="text-muted small">To</span>
        <UniversalDatePicker
          size="sm"
          type="date"
          value={draftTo}
          onChange={(e) => setDraftTo(e.target.value)}
          style={{ width: 140 }}
        />
      </div>
      <AppButton
        variant="soft-primary"
        size="sm"
        icon="solar:play-broken"
        onClick={handleLoadRange}
      >
        Load
      </AppButton>
    </div>
  )

  return (
    <CrudTabTable
      config={RESOURCE_AVAILABILITY_TAB}
      api={tabApi}
      parentRecord={record}
      columns={columns}
      can={can}
      filterParams={appliedRange}
      extraFilters={extraFilters}
      showIndex={false}
      colProps={false}
      headerActions={
        can?.update ? (
          <AppButton
            variant="soft-secondary"
            size="sm"
            icon="solar:refresh-broken"
            loading={refreshMutation.isPending}
            onClick={() => refreshMutation.mutate()}
          >
            Refresh from source
          </AppButton>
        ) : null
      }
    />
  )
}
