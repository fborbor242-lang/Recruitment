const writeAudit = (client, req, entry) => {
  const { action, entityType, entityId, reason, previousData, newData } = entry;
  return client.auditLog.create({
    data: {
      adminId: req.user.id,
      adminRole: req.user.role,
      action,
      entityType,
      entityId,
      reason,
      previousData,
      newData,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    },
  });
};

module.exports = { writeAudit };
