const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Hub = require('../models/Hub');
const { handleDatabaseError } = require('../utils/dbErrorHandler');

const SEED_HUBS = [
  {
    name: 'Ahmedabad Central Hub',
    city: 'Ahmedabad',
    pincode: '380001',
    isOperational: true,
  },
  {
    name: 'Surat Express Hub',
    city: 'Surat',
    pincode: '395003',
    isOperational: true,
  },
  {
    name: 'Vadodara Sorting Center',
    city: 'Vadodara',
    pincode: '390001',
    isOperational: true,
  },
  {
    name: 'Rajkot Maintenance Hub',
    city: 'Rajkot',
    pincode: '360001',
    isOperational: false,
  },
];

const seedHubs = async () => {
  try {
    await connectDB();

    let insertedCount = 0;
    let skippedCount = 0;

    for (const hubData of SEED_HUBS) {
      const existing = await Hub.findOne({
        name: hubData.name,
        pincode: hubData.pincode,
      });

      if (existing) {
        skippedCount += 1;
        continue;
      }

      await Hub.create(hubData);
      insertedCount += 1;
    }

    const totalHubs = await Hub.countDocuments();
    const nonOperationalCount = await Hub.countDocuments({ isOperational: false });

    console.log(
      `Hub seeding complete: ${insertedCount} inserted, ${skippedCount} already existed.`
    );
    console.log(
      `Total hubs in DB: ${totalHubs} (non-operational: ${nonOperationalCount})`
    );
  } catch (error) {
    const formatted = handleDatabaseError(error);
    console.error(
      `Seed failed (${formatted.statusCode}): ${formatted.message}`,
      formatted.details || error.message || ''
    );
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  }
};

seedHubs();
