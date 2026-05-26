const mongoose = require('mongoose');
require('dotenv').config();

async function testDatabase() {
  try {
    console.log('🔍 Testing MongoDB Connection...\n');
    
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB Connected Successfully!\n');
    
    // Get database info
    const db = mongoose.connection.db;
    const dbName = db.databaseName;
    console.log(`📊 Database Name: ${dbName}\n`);
    
    // List all collections
    const collections = await db.listCollections().toArray();
    console.log(`📁 Collections Found: ${collections.length}`);
    
    if (collections.length > 0) {
      console.log('\nExisting Collections:');
      for (const collection of collections) {
        const count = await db.collection(collection.name).countDocuments();
        console.log(`  - ${collection.name}: ${count} documents`);
      }
    } else {
      console.log('\n⏳ No collections yet (will be created when features are used)');
    }
    
    // Check if admin user exists
    const User = require('./models/User');
    const adminCount = await User.countDocuments({ role: 'admin' });
    console.log(`\n👤 Admin Users: ${adminCount}`);
    
    if (adminCount > 0) {
      const admin = await User.findOne({ role: 'admin' }).select('name email role');
      console.log(`   Email: ${admin.email}`);
      console.log(`   Name: ${admin.name}`);
    }
    
    console.log('\n✅ Database Test Complete!');
    console.log('🎉 Everything is working correctly!\n');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Database Test Failed:');
    console.error(error.message);
    process.exit(1);
  }
}

testDatabase();
