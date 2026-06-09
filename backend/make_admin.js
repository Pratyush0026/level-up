require('dotenv').config()
const mongoose = require('mongoose')
const User = require('./src/models/User.model')

async function run() {
  try {
    console.log('Connecting to database...')
    await mongoose.connect(process.env.MONGODB_URI)
    console.log('Connected!')

    console.log('Updating user role to admin...')
    const result = await User.findOneAndUpdate(
      { empId: 'EMP001' },
      { $set: { role: 'admin' } },
      { new: true }
    )

    if (result) {
      console.log('SUCCESS! User updated:')
      console.log(`- Name: ${result.name}`)
      console.log(`- Emp ID: ${result.empId}`)
      console.log(`- New Role: ${result.role}`)
    } else {
      console.log('ERROR: User with EMP ID "EMP001" not found.')
    }
  } catch (err) {
    console.error('Failed to update:', err)
  } finally {
    await mongoose.disconnect()
    console.log('Disconnected.')
  }
}

run()
