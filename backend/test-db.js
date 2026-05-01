const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config({ path: './.env' });

const uri = process.env.MONGODB_URI;
console.log('Attempting to connect to:', uri.replace(/:([^:@]+)@/, ':****@'));

mongoose.connect(uri, {
  serverSelectionTimeoutMS: 5000 // 5 seconds timeout
})
.then(() => {
  console.log('✅ Successfully connected to MongoDB Atlas!');
  process.exit(0);
})
.catch(err => {
  console.error('❌ Connection error details:');
  console.error(err);
  process.exit(1);
});
