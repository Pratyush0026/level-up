const http = require('http')

const tests = []

function post(path, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body)
    const options = {
      hostname: 'localhost',
      port: 3001,
      path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data),
      },
    }
    const req = http.request(options, (res) => {
      let raw = ''
      res.on('data', chunk => raw += chunk)
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(raw) }) }
        catch { resolve({ status: res.statusCode, body: raw }) }
      })
    })
    req.on('error', reject)
    req.write(data)
    req.end()
  })
}

function get(path, token) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3001,
      path,
      method: 'GET',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }
    const req = http.request(options, (res) => {
      let raw = ''
      res.on('data', chunk => raw += chunk)
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(raw) }) }
        catch { resolve({ status: res.statusCode, body: raw }) }
      })
    })
    req.on('error', reject)
    req.end()
  })
}

async function run() {
  console.log('\n============================')
  console.log(' LevelUp API — Live Tests')
  console.log('============================\n')

  // 1. Health check
  const health = await get('/health')
  console.log(`[1] GET /health → ${health.status}`, health.body)

  // 2. Register
  const reg = await post('/api/auth/register', {
    empId: 'EMP001',
    name: 'Pratyush Narayan',
    email: 'pratyush@levelup.com',
    phone: '9876543210',
    gender: 'male',
    age: 25,
    department: 'Engineering',
  })
  console.log(`\n[2] POST /api/auth/register → ${reg.status}`)
  console.log(JSON.stringify(reg.body, null, 2))

  const devOtp = reg.body.devOtp
  if (!devOtp) {
    console.log('\n❌ No devOtp returned — cannot continue OTP test')
    return
  }

  // 3. Verify OTP
  const verify = await post('/api/auth/verify-otp', {
    empId: 'EMP001',
    otp: devOtp,
    purpose: 'register',
  })
  console.log(`\n[3] POST /api/auth/verify-otp → ${verify.status}`)
  console.log(JSON.stringify(verify.body, null, 2))

  const token = verify.body.accessToken
  if (!token) {
    console.log('\n❌ No token — cannot continue auth tests')
    return
  }

  // 4. Get profile
  const profile = await get('/api/users/me', token)
  console.log(`\n[4] GET /api/users/me → ${profile.status}`)
  console.log(JSON.stringify(profile.body?.user ? { empId: profile.body.user.empId, name: profile.body.user.name, lifeScore: profile.body.user.lifeScore } : profile.body, null, 2))

  // 5. Get life score
  const score = await get('/api/life-score', token)
  console.log(`\n[5] GET /api/life-score → ${score.status}`)
  console.log(JSON.stringify(score.body?.lifeScore, null, 2))

  // 6. Wallet balance
  const wallet = await get('/api/wallet/balance', token)
  console.log(`\n[6] GET /api/wallet/balance → ${wallet.status}`)
  console.log(JSON.stringify(wallet.body?.wallet, null, 2))

  console.log('\n============================')
  console.log(' ALL TESTS COMPLETE ✅')
  console.log('============================\n')
}

run().catch(console.error)
