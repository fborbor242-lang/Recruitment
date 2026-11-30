const prisma = require('../utils/prisma');

// GET /api/categories (public)
const getCategories = async (req, res) => {
  try {
    const categories = await prisma.jobCategory.findMany({
      where: { isActive: true },
      include: { _count: { select: { jobs: { where: { status: 'APPROVED' } } } } },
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
    const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

    const category = await prisma.jobCategory.create({
      data: { name, slug, description, iconName },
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

    const category = await prisma.jobCategory.update({
      where: { id },
      data: { name, description, iconName, isActive },
    });
    return res.json({ success: true, data: { category } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update category.' });
  }
};

// DELETE /api/categories/:id (admin only)
const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.jobCategory.delete({ where: { id } });
    return res.json({ success: true, message: 'Category deleted.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to delete category.' });
  }
};

module.exports = { getCategories, createCategory, updateCategory, deleteCategory };
