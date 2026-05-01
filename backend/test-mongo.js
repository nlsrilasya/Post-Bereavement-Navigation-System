const { MongoClient } = require("mongodb");
const dotenv = require("dotenv");

dotenv.config({ path: "./.env" });

const uri = process.env.MONGODB_URI;
console.log("URI:", uri.replace(/:([^:@]+)@/, ":****@"));

const client = new MongoClient(uri, {
  serverSelectionTimeoutMS: 5000,
});

async function run() {
  try {
    await client.connect();
    console.log("✅ MongoClient connected successfully!");
    const dbs = await client.db().admin().listDatabases();
    console.log("Databases:", dbs.databases.map(db => db.name));
  } catch (error) {
    if (error.name === 'MongoServerError' && error.code === 8000) {
      console.error("❌ Authentication failed. Wrong username or password.");
    } else {
      console.error("❌ Error type:", error.name);
      console.error("❌ Message:", error.message);
      console.error(error);
    }
  } finally {
    await client.close();
  }
}

run();
