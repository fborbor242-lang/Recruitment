const prisma = require('../utils/prisma');

// GET /api/companies (public)
const getCompanies = async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { industry: { contains: search, mode: 'insensitive' } },
          { location: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [companies, total] = await Promise.all([
      prisma.company.findMany({
        where,
        include: {
          _count: { select: { jobs: { where: { status: 'APPROVED' } } } },
        },
        orderBy: { name: 'asc' },
        skip,
        take: parseInt(limit),
      }),
      prisma.company.count({ where }),
    ]);

    return res.json({
      success: true,
      data: {
        companies,
        pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch companies.' });
  }
};

// GET /api/companies/:id (public)
const getCompanyById = async (req, res) => {
  try {
    const { id } = req.params;
    const company = await prisma.company.findUnique({
      where: { id },
      include: {
        jobs: {
          where: { status: 'APPROVED' },
          include: { category: true },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        _count: { select: { jobs: { where: { status: 'APPROVED' } } } },
      },
    });

    if (!company) return res.status(404).json({ success: false, message: 'Company not found.' });
    return res.json({ success: true, data: { company } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch company.' });
  }
};

// PUT /api/companies/my (employer)
const updateMyCompany = async (req, res) => {
  try {
    const { name, description, website, location, industry, size, foundedYear } = req.body;

    if (!req.user.company) {
      // Create company if doesn't exist
      const company = await prisma.company.create({
        data: {
          userId: req.user.id, name, description, website, location,
          industry, size, foundedYear: foundedYear ? parseInt(foundedYear) : null,
        },
      });
      return res.status(201).json({ success: true, message: 'Company profile created.', data: { company } });
    }

    const company = await prisma.company.update({
      where: { userId: req.user.id },
      data: {
        name, description, website, location, industry, size,
        foundedYear: foundedYear ? parseInt(foundedYear) : null,
      },
    });

    return res.json({ success: true, message: 'Company profile updated.', data: { company } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update company.' });
  }
};

module.exports = { getCompanies, getCompanyById, updateMyCompany };
