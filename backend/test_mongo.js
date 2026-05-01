const mongoose = require('mongoose');
const uri = 'mongodb+srv://nlsrilasya_db:database1@cluster0.xke35hb.mongodb.net/?retryWrites=true&w=majority';
console.log('attempting connection...');
mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })
  .then(() => {
    console.log('connected');
    process.exit(0);
  })
  .catch(err => {
    console.error('error:', err.message);
    process.exit(1);
  });
