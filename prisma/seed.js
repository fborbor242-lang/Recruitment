const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create categories
  const categories = [
    { name: 'Technology', slug: 'technology', iconName: 'Monitor', description: 'Software, IT, and tech roles' },
    { name: 'Marketing', slug: 'marketing', iconName: 'TrendingUp', description: 'Marketing and advertising roles' },
    { name: 'Finance', slug: 'finance', iconName: 'DollarSign', description: 'Finance and accounting roles' },
    { name: 'Healthcare', slug: 'healthcare', iconName: 'Heart', description: 'Medical and healthcare roles' },
    { name: 'Education', slug: 'education', iconName: 'BookOpen', description: 'Teaching and education roles' },
    { name: 'Design', slug: 'design', iconName: 'Palette', description: 'UI/UX and graphic design' },
    { name: 'Sales', slug: 'sales', iconName: 'ShoppingCart', description: 'Sales and business development' },
    { name: 'Engineering', slug: 'engineering', iconName: 'Settings', description: 'Civil, mechanical, and other engineering' },
  ];

  for (const cat of categories) {
    await prisma.jobCategory.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
  }
  console.log('✅ Categories created');

  // Create Admin user
  const adminPassword = await bcrypt.hash('Admin@123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@jobconnect.com' },
    update: {},
    create: {
      email: 'admin@jobconnect.com',
      password: adminPassword,
      firstName: 'Super',
      lastName: 'Admin',
      role: 'ADMIN',
    },
  });
  console.log('✅ Admin created:', admin.email);

  // Create a demo Employer
  const employerPassword = await bcrypt.hash('Employer@123', 10);
  const employer = await prisma.user.upsert({
    where: { email: 'employer@techcorp.com' },
    update: {},
    create: {
      email: 'employer@techcorp.com',
      password: employerPassword,
      firstName: 'John',
      lastName: 'Smith',
      role: 'EMPLOYER',
      company: {
        create: {
          name: 'TechCorp Solutions',
          description: 'A leading technology company specializing in software development.',
          website: 'https://techcorp.com',
          location: 'New York, USA',
          industry: 'Technology',
          size: '100-500',
          foundedYear: 2015,
        },
      },
    },
  });
  console.log('✅ Employer created:', employer.email);

  // Create a demo Job Seeker
  const seekerPassword = await bcrypt.hash('Seeker@123', 10);
  const seeker = await prisma.user.upsert({
    where: { email: 'seeker@example.com' },
    update: {},
    create: {
      email: 'seeker@example.com',
      password: seekerPassword,
      firstName: 'Jane',
      lastName: 'Doe',
      role: 'JOB_SEEKER',
      jobSeekerProfile: {
        create: {
          headline: 'Full-Stack Developer',
          bio: 'Passionate developer with 3 years of experience.',
          phone: '+1234567890',
          location: 'San Francisco, USA',
          skills: 'JavaScript, React, Node.js, PostgreSQL',
          experience: 3,
          isAvailable: true,
        },
      },
    },
  });
  console.log('✅ Job Seeker created:', seeker.email);

  console.log('🎉 Database seeded successfully!');
  console.log('\n📋 Test Credentials:');
  console.log('  Admin:    admin@jobconnect.com    / Admin@123');
  console.log('  Employer: employer@techcorp.com   / Employer@123');
  console.log('  Seeker:   seeker@example.com      / Seeker@123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
