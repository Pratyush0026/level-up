require('dotenv').config()
const mongoose = require('mongoose')
const User = require('./src/models/User.model')

async function run() {
  try {
    console.log('Connecting to DB...')
    await mongoose.connect(process.env.MONGODB_URI)
    console.log('Connected!')

    // Find EMP003
    const userBefore = await User.findOne({ empId: 'EMP003' })
    if (!userBefore) {
      throw new Error('EMP003 not found in DB')
    }

    console.log('\n--- BEFORE UPDATE ---')
    console.log(`- Email: ${userBefore.email}`)
    console.log(`- Gender: ${userBefore.gender}`)
    console.log(`- Age: ${userBefore.age}`)

    // Run updates (simulating user.controller.js updates)
    const updates = {
      name: 'New Test Name',
      gender: 'female',
      age: 26,
      email: 'updated_emp3@gmail.com',
      department: 'Finance'
    }

    const updatedUser = await User.findByIdAndUpdate(
      userBefore._id,
      { $set: updates },
      { new: true, runValidators: true }
    )

    console.log('\n--- AFTER UPDATE ---')
    console.log(`- Email: ${updatedUser.email}`)
    console.log(`- Gender: ${updatedUser.gender}`)
    console.log(`- Age: ${updatedUser.age}`)

    // Restore original values so we don't mess up user state
    await User.findByIdAndUpdate(userBefore._id, {
      $set: {
        name: userBefore.name,
        gender: userBefore.gender,
        age: userBefore.age,
        email: userBefore.email,
        department: userBefore.department
      }
    })
    console.log('\nOriginal values restored.')

  } catch (err) {
    console.error(err)
  } finally {
    await mongoose.disconnect()
  }
}

run()
