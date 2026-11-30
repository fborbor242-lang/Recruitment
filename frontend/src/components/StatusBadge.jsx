import React from 'react'

const statusConfig = {
  // Application statuses
  PENDING:     { label: 'Pending',     classes: 'bg-yellow-100 text-yellow-700' },
  REVIEWED:    { label: 'Reviewed',    classes: 'bg-blue-100 text-blue-700' },
  SHORTLISTED: { label: 'Shortlisted', classes: 'bg-purple-100 text-purple-700' },
  REJECTED:    { label: 'Rejected',    classes: 'bg-red-100 text-red-700' },
  HIRED:       { label: 'Hired',       classes: 'bg-green-100 text-green-700' },
  // Job statuses
  APPROVED:    { label: 'Approved',    classes: 'bg-green-100 text-green-700' },
  CLOSED:      { label: 'Closed',      classes: 'bg-gray-100 text-gray-600' },
}

export default function StatusBadge({ status }) {
  const config = statusConfig[status] || { label: status, classes: 'bg-gray-100 text-gray-600' }
  return <span className={`badge ${config.classes}`}>{config.label}</span>
}
