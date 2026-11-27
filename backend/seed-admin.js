const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
require('dotenv').config({ quiet: true });
const Role = require('./src/models/Role');
const User = require('./src/models/User');

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/corehr');
    console.log('Connected to MongoDB');

    // Clear existing
    await Role.deleteMany({});
    await User.deleteMany({});

    // Create roles
    const adminRole = await Role.create({
      name: 'Admin',
      description: 'Super admin with full access',
      permissions: ['*'],
      isDefault: false,
      isActive: true,
    });

    const hrRole = await Role.create({
      name: 'HR',
      description: 'HR manager',
      permissions: ['employee.view', 'employee.create', 'employee.edit', 'leave.view', 'payroll.view'],
      isDefault: false,
      isActive: true,
    });

    const employeeRole = await Role.create({
      name: 'Employee',
      description: 'Employee',
      permissions: ['employee.view.own'],
      isDefault: true,
      isActive: true,
    });

    const hash = await bcrypt.hash('password123', 10);

    // Create Admin user
    await User.create({
      name: 'System Admin',
      email: 'admin@lyrcon.com',
      password: hash,
      role: adminRole._id,
      isActive: true,
      mustChangePassword: false,
    });

    // Create HR user
    await User.create({
      name: 'HR Manager',
      email: 'hr@lyrcon.com',
      password: hash,
      role: hrRole._id,
      isActive: true,
      mustChangePassword: false,
    });

    console.log('Seeded successfully!');
    console.log('Admin: admin@lyrcon.com / password123');
    console.log('HR: hr@lyrcon.com / password123');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
}

seed();
