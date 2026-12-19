const prisma = require('../utils/prisma');
const { writeAudit } = require('../utils/audit');

const createSlug = (name) => name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

// GET /api/categories (public)
const getCategories = async (req, res) => {
  try {
    const isAdminRequest = req.user?.role === 'ADMIN';
    const categories = await prisma.jobCategory.findMany({
      where: isAdminRequest ? {} : { isActive: true },
      include: {
        _count: {
          select: {
            jobs: {
              where: {
                status: 'APPROVED',
                OR: [{ deadline: null }, { deadline: { gte: new Date() } }],
                company: { isVerified: true, status: 'VERIFIED' },
              },
            },
          },
        },
      },
      orderBy: { name: 'asc' },
    });
    return res.json({ success: true, data: { categories } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch categories.' });
  }
};

// POST /api/categories (admin only)
const createCategory = async (req, res) => {
  try {
    const { name, description, iconName } = req.body;
    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Category name is required.' });
    }
    const slug = createSlug(name.trim());

    const category = await prisma.$transaction(async (tx) => {
      const created = await tx.jobCategory.create({
        data: { name: name.trim(), slug, description, iconName },
      });
      await writeAudit(tx, req, {
        action: 'CATEGORY_CREATED',
        entityType: 'JOB_CATEGORY',
        entityId: created.id,
        newData: { name: created.name, slug: created.slug },
      });
      return created;
    });
    return res.status(201).json({ success: true, data: { category } });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ success: false, message: 'Category already exists.' });
    }
    return res.status(500).json({ success: false, message: 'Failed to create category.' });
  }
};

// PUT /api/categories/:id (admin only)
const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, iconName, isActive } = req.body;

    if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
      return res.status(400).json({ success: false, message: 'Category name cannot be empty.' });
    }
    if (isActive !== undefined && typeof isActive !== 'boolean') {
      return res.status(400).json({ success: false, message: 'Category status must be true or false.' });
    }

    const category = await prisma.$transaction(async (tx) => {
      const current = await tx.jobCategory.findUnique({ where: { id } });
      if (!current) return null;
      const updated = await tx.jobCategory.update({
        where: { id },
        data: {
          ...(name !== undefined && { name: name.trim() }),
          ...(name !== undefined && { slug: createSlug(name.trim()) }),
          ...(description !== undefined && { description }),
          ...(iconName !== undefined && { iconName }),
          ...(isActive !== undefined && { isActive }),
        },
      });
      await writeAudit(tx, req, {
        action: isActive === false ? 'CATEGORY_DEACTIVATED' : isActive === true ? 'CATEGORY_ACTIVATED' : 'CATEGORY_UPDATED',
        entityType: 'JOB_CATEGORY',
        entityId: id,
        previousData: { name: current.name, slug: current.slug, isActive: current.isActive },
        newData: { name: updated.name, slug: updated.slug, isActive: updated.isActive },
      });
      return updated;
    });
    if (!category) return res.status(404).json({ success: false, message: 'Category not found.' });
    return res.json({ success: true, data: { category } });
  } catch (error) {
    if (error.code === 'P2002') return res.status(409).json({ success: false, message: 'Category name or slug already exists.' });
    console.error('Update category error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update category.' });
  }
};

// DELETE /api/categories/:id (admin only)
const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await prisma.$transaction(async (tx) => {
      const current = await tx.jobCategory.findUnique({ where: { id } });
      if (!current) return { error: 'NOT_FOUND' };
      const jobCount = await tx.job.count({ where: { categoryId: id } });
      if (jobCount > 0) return { error: 'IN_USE' };
      await tx.jobCategory.delete({ where: { id } });
      await writeAudit(tx, req, {
        action: 'CATEGORY_DELETED',
        entityType: 'JOB_CATEGORY',
        entityId: id,
        previousData: { name: current.name, slug: current.slug },
      });
      return { success: true };
    });
    if (result.error === 'NOT_FOUND') return res.status(404).json({ success: false, message: 'Category not found.' });
    if (result.error === 'IN_USE') {
      return res.status(409).json({ success: false, message: 'Category is used by existing vacancies. Deactivate it instead.' });
    }
    return res.json({ success: true, message: 'Category deleted.' });
  } catch (error) {
    console.error('Delete category error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete category.' });
  }
};

module.exports = { getCategories, createCategory, updateCategory, deleteCategory };
