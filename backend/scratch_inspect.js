require('dotenv').config()
const mongoose = require('mongoose')
const User = require('./src/models/User.model')

async function run() {
  try {
    await mongoose.connect(process.env.MONGODB_URI)
    console.log('--- USERS DETAIL ---')
    const users = await User.find({}, 'empId name role email gender age').lean()
    console.log(JSON.stringify(users, null, 2))
  } catch (err) {
    console.error(err)
  } finally {
    await mongoose.disconnect()
  }
}

run()
