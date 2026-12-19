import React from 'react'

const statusConfig = {
  // Application statuses
  PENDING:     { label: 'Pending',     classes: 'bg-yellow-100 text-yellow-700' },
  REVIEWED:    { label: 'Reviewed',    classes: 'bg-blue-100 text-blue-700' },
  SHORTLISTED: { label: 'Shortlisted', classes: 'bg-purple-100 text-purple-700' },
  REJECTED:    { label: 'Rejected',    classes: 'bg-red-100 text-red-700' },
  HIRED:       { label: 'Hired',       classes: 'bg-green-100 text-green-700' },
  WITHDRAWN:   { label: 'Withdrawn',   classes: 'bg-gray-100 text-gray-600' },
  // Job statuses
  PENDING_VERIFICATION: { label: 'Pending verification', classes: 'bg-amber-100 text-amber-700' },
  VERIFIED:    { label: 'Verified',    classes: 'bg-green-100 text-green-700' },
  SUSPENDED:   { label: 'Suspended',   classes: 'bg-red-100 text-red-700' },
  UNDER_INVESTIGATION: { label: 'Under investigation', classes: 'bg-blue-100 text-blue-700' },
  RESOLVED:    { label: 'Resolved',    classes: 'bg-green-100 text-green-700' },
  DISMISSED:   { label: 'Dismissed',   classes: 'bg-gray-100 text-gray-600' },
  APPROVED:    { label: 'Approved',    classes: 'bg-green-100 text-green-700' },
  ARCHIVED:    { label: 'Archived',    classes: 'bg-gray-100 text-gray-600' },
  CLOSED:      { label: 'Closed',      classes: 'bg-gray-100 text-gray-600' },
}

export default function StatusBadge({ status }) {
  const config = statusConfig[status] || { label: status, classes: 'bg-gray-100 text-gray-600' }
  return <span className={`badge ${config.classes}`}>{config.label}</span>
}
