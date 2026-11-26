import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { walletApi } from '../services/api'
import AppHeader from '../components/AppHeader'
import Navbar from '../components/Navbar'
import walletIcon from '../assets/icons/wallet-icon.svg'
import './WalletPage.css'

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true)
      return
    }
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

export default function WalletPage() {
  const navigate = useNavigate()
  
  // Wallet state
  const [balanceInfo, setBalanceInfo] = useState({
    balance: 0,
    totalSaved: 0,
    monthSaved: 0,
    monthSpent: 0
  })
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false)
  const [addAmount, setAddAmount] = useState('')
  const [addLoading, setAddLoading] = useState(false)
  const [addError, setAddError] = useState('')

  const [showWithdrawModal, setShowWithdrawModal] = useState(false)
  const [withdrawForm, setWithdrawForm] = useState({
    amount: '',
    bankAccount: '',
    ifsc: '',
    accountHolderName: ''
  })
  const [withdrawLoading, setWithdrawLoading] = useState(false)
  const [withdrawError, setWithdrawError] = useState('')

  // Fetch initial data
  const fetchData = async () => {
    setLoading(true)
    setError('')
    try {
      const [balRes, txnRes] = await Promise.all([
        walletApi.getBalance(),
        walletApi.getTransactions(1)
      ])
      if (balRes.success) setBalanceInfo(balRes.wallet)
      if (txnRes.success) setTransactions(txnRes.data || [])
    } catch (err) {
      setError(err.message || 'Failed to load wallet data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // Add Money handler with Razorpay
  const handleAddMoney = async (e) => {
    e.preventDefault()
    const amountNum = parseFloat(addAmount)
    if (!amountNum || amountNum < 1) {
      setAddError('Minimum amount is ₹1')
      return
    }

    setAddLoading(true)
    setAddError('')

    try {
      // 1. Create order on backend
      const orderData = await walletApi.createOrder(amountNum)
      
      // 2. Load Razorpay SDK
      const sdkLoaded = await loadRazorpayScript()
      if (!sdkLoaded) {
        throw new Error('Razorpay SDK failed to load. Please check your internet connection.')
      }

      // 3. Configure Razorpay Options
      const options = {
        key: orderData.key,
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'LevelUp Wallet',
        description: `Wallet Topup - ₹${amountNum}`,
        order_id: orderData.orderId,
        prefill: {
          name: orderData.prefill.name || '',
          email: orderData.prefill.email || ''
        },
        theme: {
          color: '#8100D1'
        },
        handler: async function (response) {
          // 4. Verify payment on backend
          setAddLoading(true)
          try {
            const verifyRes = await walletApi.verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            })
            
            if (verifyRes.success) {
              setShowAddModal(false)
              setAddAmount('')
              // Refresh wallet data
              await fetchData()
            } else {
              setAddError(verifyRes.message || 'Payment verification failed')
            }
          } catch (verErr) {
            setAddError(verErr.message || 'Failed to verify payment with server')
          } finally {
            setAddLoading(false)
          }
        },
        modal: {
          ondismiss: function () {
            setAddLoading(false)
          }
        }
      }

      const rzp = new window.Razorpay(options)
      rzp.on('payment.failed', function (response) {
        setAddError(response.error.description || 'Payment failed')
        setAddLoading(false)
      })
      rzp.open()

    } catch (err) {
      setAddError(err.message || 'Something went wrong')
      setAddLoading(false)
    }
  }

  // Withdraw Money handler
  const handleWithdraw = async (e) => {
    e.preventDefault()
    const amountNum = parseFloat(withdrawForm.amount)
    if (!amountNum || amountNum < 100) {
      setWithdrawError('Minimum withdrawal is ₹100')
      return
    }
    if (amountNum > balanceInfo.balance) {
      setWithdrawError('Insufficient balance')
      return
    }
    if (!withdrawForm.bankAccount || !withdrawForm.ifsc || !withdrawForm.accountHolderName) {
      setWithdrawError('All fields are required')
      return
    }

    setWithdrawLoading(true)
    setWithdrawError('')

    try {
      const res = await walletApi.withdraw({
        amount: amountNum,
        bankAccount: withdrawForm.bankAccount.trim(),
        ifsc: withdrawForm.ifsc.trim().toUpperCase(),
        accountHolderName: withdrawForm.accountHolderName.trim()
      })

      if (res.success) {
        setShowWithdrawModal(false)
        setWithdrawForm({ amount: '', bankAccount: '', ifsc: '', accountHolderName: '' })
        // Refresh wallet data
        await fetchData()
      } else {
        setWithdrawError(res.message || 'Withdrawal request failed')
      }
    } catch (err) {
      setWithdrawError(err.message || 'Withdrawal request failed')
    } finally {
      setWithdrawLoading(false)
    }
  }

  // Helper parser for transactions
  const getTxnDisplay = (txn) => {
    const isCredit = ['credit', 'cashback', 'reward'].includes(txn.type)
    const prefix = isCredit ? '+' : '−'
    const emoji = txn.category === 'withdrawal' ? '🏦' : (isCredit ? '📥' : '📤')
    
    let dateStr = 'Just now'
    if (txn.createdAt) {
      dateStr = new Date(txn.createdAt).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      })
    }

    return {
      label: txn.description || (isCredit ? 'Deposit' : 'Withdrawal'),
      date: dateStr,
      amount: `${prefix}₹${txn.amount.toLocaleString('en-IN')}`,
      positive: isCredit,
      emoji
    }
  }

  return (
    <div className="wallet-root">
      <AppHeader />

      <div className="wallet-scroll">
        <h2 className="wallet-heading">Wallet</h2>

        {error && <div className="wallet-error-alert">{error}</div>}

        {/* Balance card */}
        <div className="wallet-balance-card">
          <div className="wbc-left">
            <p className="wbc-label">Total savings</p>
            <p className="wbc-amount">₹{balanceInfo.balance.toLocaleString('en-IN')}</p>
            <p className="wbc-change"><span className="wbc-change-arrow">↑</span> {balanceInfo.monthSaved.toLocaleString('en-IN')} <span className="wbc-change-muted">this month</span></p>
          </div>
          <img src={walletIcon} alt="" className="wbc-icon" />
        </div>

        {/* Action buttons */}
        <div className="wallet-actions">
          <button className="wa-btn" onClick={() => { setAddError(''); setShowAddModal(true); }}>
            <span className="wa-btn-icon">📥</span>
            <span>Add money</span>
          </button>
          <button className="wa-btn" onClick={() => { setWithdrawError(''); setShowWithdrawModal(true); }}>
            <span className="wa-btn-icon">📤</span>
            <span>Withdraw</span>
          </button>
        </div>

        {/* Recent transactions */}
        <div className="wallet-txn-header">
          <span className="wallet-txn-title">Recent transactions</span>
          <button className="view-all-btn" onClick={fetchData}>Refresh</button>
        </div>

        {loading ? (
          <div className="wallet-loader">
            <span className="btn-spinner" style={{ borderColor: 'rgba(129,0,209,0.3)', borderTopColor: '#8100D1' }} />
          </div>
        ) : transactions.length === 0 ? (
          <div className="wallet-empty-state">
            <span className="empty-emoji">💸</span>
            <p>No transactions yet.</p>
          </div>
        ) : (
          <div className="wallet-txn-list">
            {transactions.map((txn, i) => {
              const display = getTxnDisplay(txn)
              return (
                <div key={txn._id || i}>
                  <div className="txn-row">
                    <div className="txn-icon-fallback">
                      <span style={{ fontSize: '18px' }}>{display.emoji}</span>
                    </div>
                    <div className="txn-body">
                      <p className="txn-label">{display.label}</p>
                      <p className="txn-date">{display.date}</p>
                    </div>
                    <span className={`txn-amount ${display.positive ? 'positive' : 'negative'}`}>
                      {display.amount}
                    </span>
                  </div>
                  {i < transactions.length - 1 && <div className="txn-divider" />}
                </div>
              )
            })}
          </div>
        )}

        <div style={{ height: 24 }} />
      </div>

      {/* ADD MONEY MODAL */}
      {showAddModal && (
        <div className="wallet-modal-overlay" onClick={() => !addLoading && setShowAddModal(false)}>
          <div className="wallet-modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add Money to Wallet</h3>
              <button className="modal-close" onClick={() => setShowAddModal(false)} disabled={addLoading}>&times;</button>
            </div>
            
            {addError && <div className="modal-error-alert">{addError}</div>}
            
            <form onSubmit={handleAddMoney} className="modal-form">
              <div className="form-group">
                <label className="form-label">Amount (Rupees)</label>
                <div className="input-with-symbol">
                  <span className="currency-symbol">₹</span>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="Enter amount (e.g. 500)"
                    value={addAmount}
                    onChange={e => setAddAmount(e.target.value)}
                    min="1"
                    disabled={addLoading}
                    required
                  />
                </div>
              </div>
              <button type="submit" className="btn-primary w-full" disabled={addLoading || !addAmount}>
                {addLoading ? <span className="btn-spinner" /> : 'Proceed to Pay'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* WITHDRAW MODAL */}
      {showWithdrawModal && (
        <div className="wallet-modal-overlay" onClick={() => !withdrawLoading && setShowWithdrawModal(false)}>
          <div className="wallet-modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Withdraw to Bank</h3>
              <button className="modal-close" onClick={() => setShowWithdrawModal(false)} disabled={withdrawLoading}>&times;</button>
            </div>
            
            {withdrawError && <div className="modal-error-alert">{withdrawError}</div>}
            
            <form onSubmit={handleWithdraw} className="modal-form">
              <div className="form-group">
                <label className="form-label">Amount (Min ₹100)</label>
                <div className="input-with-symbol">
                  <span className="currency-symbol">₹</span>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="Enter amount"
                    value={withdrawForm.amount}
                    onChange={e => setWithdrawForm(p => ({ ...p, amount: e.target.value }))}
                    min="100"
                    max={balanceInfo.balance}
                    disabled={withdrawLoading}
                    required
                  />
                </div>
                <small className="form-hint">Available balance: ₹{balanceInfo.balance.toLocaleString('en-IN')}</small>
              </div>

              <div className="form-group">
                <label className="form-label">Account Holder Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="As in bank records"
                  value={withdrawForm.accountHolderName}
                  onChange={e => setWithdrawForm(p => ({ ...p, accountHolderName: e.target.value }))}
                  disabled={withdrawLoading}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Bank Account Number</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Enter full account number"
                  value={withdrawForm.bankAccount}
                  onChange={e => setWithdrawForm(p => ({ ...p, bankAccount: e.target.value }))}
                  disabled={withdrawLoading}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">IFSC Code</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. SBIN0001234"
                  value={withdrawForm.ifsc}
                  onChange={e => setWithdrawForm(p => ({ ...p, ifsc: e.target.value }))}
                  disabled={withdrawLoading}
                  autoCapitalize="characters"
                  required
                />
              </div>

              <button type="submit" className="btn-primary w-full" disabled={withdrawLoading || !withdrawForm.amount || !withdrawForm.bankAccount || !withdrawForm.ifsc || !withdrawForm.accountHolderName}>
                {withdrawLoading ? <span className="btn-spinner" /> : 'Confirm Withdrawal'}
              </button>
            </form>
          </div>
        </div>
      )}

      <Navbar />
    </div>
  )
}