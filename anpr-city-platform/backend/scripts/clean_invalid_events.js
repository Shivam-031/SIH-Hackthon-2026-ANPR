require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const DetectionEvent = require('../src/models/DetectionEvent');
const { isValidVehiclePlate } = require('../src/utils/plateValidator');

async function cleanInvalidEvents() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.log('No MONGODB_URI found in .env');
    return;
  }

  console.log('Connecting to MongoDB...');
  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
    console.log('Connected to MongoDB.');

    const allEvents = await DetectionEvent.find();
    console.log(`Found ${allEvents.length} total events in MongoDB.`);

    const invalidIds = [];
    for (const evt of allEvents) {
      if (!isValidVehiclePlate(evt.plate_number)) {
        console.log(`[Flagged for removal] Invalid plate: "${evt.plate_number}" (ID: ${evt._id})`);
        invalidIds.push(evt._id);
      } else {
        console.log(`[Preserving valid vehicle] "${evt.plate_number}"`);
      }
    }

    if (invalidIds.length > 0) {
      const result = await DetectionEvent.deleteMany({ _id: { $in: invalidIds } });
      console.log(`\nSuccessfully deleted ${result.deletedCount} invalid detection events from MongoDB.`);
    } else {
      console.log('\nNo invalid detection events found in database.');
    }

  } catch (err) {
    console.error('Error connecting to or cleaning MongoDB:', err.message);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
  }
}

cleanInvalidEvents();

