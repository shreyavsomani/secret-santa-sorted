import { useState, useEffect } from 'react'
import './App.css'

function App() {
  const [activeForm, setActiveForm] = useState('')
  const [exchangeName, setExchangeName] = useState('')
  const [exchangeBudget, setExchangeBudget] = useState('')
  const [createdCode, setCreatedCode] = useState(
  () => sessionStorage.getItem('organizerExchangeCode') || ''
)
  const [organizerToken, setOrganizerToken] = useState(() => {
  const savedCode = sessionStorage.getItem('organizerExchangeCode')

  if (!savedCode) return ''

  return sessionStorage.getItem(`organizerToken_${savedCode}`) || ''
})
  const [joinCode, setJoinCode] = useState('')
  const [participantName, setParticipantName] = useState('')
  const [joinMessage, setJoinMessage] = useState('')
  const [showParticipants, setShowParticipants] = useState(false)
  const [participantList, setParticipantList] = useState([])
  const [wishlist, setWishlist] = useState('')
  const [wishlistItems, setWishlistItems] = useState([])
  const [savedExclusions, setSavedExclusions] = useState([])
  const [excludedName, setExcludedName] = useState('')
  const [exclusionMessage, setExclusionMessage] = useState('')
  const [currentParticipant, setCurrentParticipant] = useState(
  () => sessionStorage.getItem('participantName') || ''
)

const [currentExchangeCode, setCurrentExchangeCode] = useState(
  () => sessionStorage.getItem('participantExchangeCode') || ''
)

const [participantToken, setParticipantToken] = useState(() => {
  const code = sessionStorage.getItem('participantExchangeCode')
  const name = sessionStorage.getItem('participantName')

  if (!code || !name) return ''

  return sessionStorage.getItem(
  `participantToken_${code}_${name.toLowerCase()}`
) || ''
})
  const [giftIsOpen, setGiftIsOpen] = useState(false)
  const [showConfetti, setShowConfetti] = useState(false)
  useEffect(() => {
  const loadParticipantDetails = async () => {
    if (!currentParticipant || !currentExchangeCode || !participantToken) {
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:3001/api/exchanges/${currentExchangeCode}/me`,
        {
          headers: {
            Authorization: `Bearer ${participantToken}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Could not load participant details.');
      }

      setWishlistItems(result.wishlist || []);
      setSavedExclusions(result.exclusions || []);
    } catch (error) {
      console.error('Load participant details error:', error);
    }
  };

  loadParticipantDetails();
}, [currentParticipant, currentExchangeCode, participantToken]);
  

const handleCreateExchange = async () => {
  if (
    !exchangeName.trim() ||
    !exchangeBudget ||
    Number(exchangeBudget) <= 0
  ) {
    alert('Please enter a valid exchange name and budget.')
    return
  }

  const code = Math.random()
    .toString(36)
    .substring(2, 8)
    .toUpperCase()

  const newExchange = {
    code,
    name: exchangeName.trim(),
    budget: Number(exchangeBudget),
  }

  try {
    const response = await fetch('http://localhost:3001/api/exchanges', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(newExchange),
    })

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Could not create exchange.')
    }

    setCreatedCode(result.exchange.exchangeCode)
setOrganizerToken(result.organizerToken)

sessionStorage.setItem(
  `organizerToken_${result.exchange.exchangeCode}`,
  result.organizerToken
)

sessionStorage.setItem(
  'organizerExchangeCode',
  result.exchange.exchangeCode
)
    alert('Exchange saved successfully! 🎉')
  } catch (error) {
    console.error('Create exchange error:', error)
    alert(error.message)
  }
}


const handleJoinExchange = async () => {
  if (!participantName.trim() || !joinCode.trim()) {
    setJoinMessage('Please enter your name and invitation code.')
    return
  }

  try {
    const response = await fetch(
      `http://localhost:3001/api/exchanges/${joinCode.trim().toUpperCase()}/join`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          participantName: participantName.trim(),
        }),
      }
    )

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Could not join exchange.')
    }

    setCurrentParticipant(participantName.trim())
    setCurrentExchangeCode(joinCode.trim().toUpperCase())
    sessionStorage.setItem('participantName', participantName.trim())
    sessionStorage.setItem(
    'participantExchangeCode',
    joinCode.trim().toUpperCase()
    )
    setParticipantToken(result.participantToken)
    sessionStorage.setItem(
  `participantToken_${joinCode.trim().toUpperCase()}_${participantName.trim().toLowerCase()}`,
  result.participantToken
)
    setWishlistItems(result.exchange.wishlist || [])

    setJoinMessage(
      `🎉 Welcome, ${participantName.trim()}! You joined ${result.exchange.name}.`
    )
  } catch (error) {
    console.error('Join exchange error:', error)
    setJoinMessage(error.message)
  }
}


const handleAddWishlistItem = async () => {
  if (!wishlist.trim() || !currentParticipant || !currentExchangeCode) {
    return
  }

  try {
    const response = await fetch(
      `http://localhost:3001/api/exchanges/${currentExchangeCode}/wishlist`,
      {
        method: 'POST',
        headers: {
  'Content-Type': 'application/json',
  Authorization: `Bearer ${participantToken}`,
},
        body: JSON.stringify({
          participantName: currentParticipant,
          wishlistItem: wishlist.trim(),
        }),
      }
    )

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Could not save wishlist.')
    }

    setWishlistItems([...result.wishlist])
    setWishlist('')
    alert('Wishlist item saved successfully! 🎁')
  } catch (error) {
    console.error('Wishlist error:', error)
    alert(error.message)
  }
}

const handleAddExclusion = async () => {
  if (!excludedName.trim() || !currentParticipant || !currentExchangeCode) {
    setExclusionMessage('Please enter a participant name.')
    return
  }

  try {
    const response = await fetch(
      `http://localhost:3001/api/exchanges/${currentExchangeCode}/exclusions`,
      {
        method: 'POST',
        headers: {
  'Content-Type': 'application/json',
  Authorization: `Bearer ${participantToken}`,
},
        body: JSON.stringify({
          participantName: currentParticipant,
          excludedName: excludedName.trim(),
        }),
      }
    )

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Could not save exclusion.')
    }

    setExclusionMessage(result.message)
    setExcludedName('')
  } catch (error) {
    console.error('Exclusion error:', error)
    setExclusionMessage(error.message)
  }
}


const handleViewParticipants = async () => {
  try {
    const response = await fetch(
  `http://localhost:3001/api/exchanges/${createdCode}/participants`,
  {
    headers: {
      Authorization: `Bearer ${organizerToken}`,
    },
  }
)

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Could not load participants.')
    }

    setParticipantList(result.participants)
    setShowParticipants(true)
  } catch (error) {
    console.error('Participants error:', error)
    alert(error.message)
  }
}

const handleGenerateMatches = async () => {
  if (!createdCode) {
    alert('Please create an exchange first.')
    return
  }

  const confirmed = window.confirm(
    'Are you sure? Matches can only be generated once.'
  )

  if (!confirmed) return

  try {
    const response = await fetch(
  `http://localhost:3001/api/exchanges/${createdCode}/generate`,
  {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${organizerToken}`,
    },
  }
)

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Could not generate matches.')
    }

    alert('🎉 Secret Santa matches generated successfully!')
  } catch (error) {
    console.error('Generate matches error:', error)
    alert(error.message)
  }
}
const handleRevealMatch = async () => {
  const code = currentExchangeCode || joinCode || createdCode;
  const name = currentParticipant || participantName;

  if (!code || !name) {
    alert("Please join an exchange first.");
    return;
  }

  try {
    const response = await fetch(
      `http://localhost:3001/api/exchanges/${code}/reveal`,
      {
        method: "POST",
        headers: {
  "Content-Type": "application/json",
  Authorization: `Bearer ${participantToken}`,
},
        body: JSON.stringify({
          participantName: name,
        }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Could not reveal your match.");
    }

    alert(`🎁 Your Secret Santa recipient is: ${result.recipient}`);
  } catch (error) {
    alert(error.message);
  }
};

  const handleGiftClick = () => {
    const opening = !giftIsOpen

    setGiftIsOpen(opening)

    if (opening) {
      setShowConfetti(true)

      setTimeout(() => {
        setShowConfetti(false)
      }, 2500)
    }
  }

  return (
    <div className="app">
      {showConfetti && (
  <div className="confetti-layer" aria-hidden="true">
    {Array.from({ length: 65 }, (_, i) => (
      <span
        className="confetti-piece"
        key={i}
        style={{
          left: `${(i * 37) % 100}%`,
          animationDelay: `${(i % 12) * 0.08}s`,
        }}
      />
    ))}
  </div>
)}
      <nav className="navbar">
        <a className="brand" href="/">
          <span className="brand-icon">🎁</span>
          Secret Santa<span className="brand-accent">, Sorted.</span>
        </a>

        <div className="nav-links">
          <a href="#how-it-works">How it works</a>
          <button className="nav-button" onClick={() => setActiveForm('join')}>
            Join an exchange
          </button>
        </div>
      </nav>

      <main>
        <section className="hero">
          <div className="snowflake snowflake-one">❄</div>
          <div className="snowflake snowflake-two">✳</div>

          <div className="hero-content">
            <span className="eyebrow">✨ MAKE THIS WINTER MAGICAL</span>

            <h1>
              Give a little joy.
              <br />
              <span>Keep the surprise.</span>
            </h1>

            <p className="hero-description">
              Secret Santa made simple. Bring your friends together,
              wherever they are, and let the festive magic begin.
            </p>

            <div className="hero-actions">
              <button
                className="primary-button"
                onClick={() => setActiveForm('create')}
              >
                Create an exchange <span>→</span>
              </button>

              <button
                className="secondary-button"
                onClick={() => setActiveForm('join')}
              >
                Join with a code
              </button>
            </div>

            <p className="privacy-note">
              🔒 Your assignments stay secret. That's the magic.
            </p>
          </div>

          <div className={`gift-illustration ${giftIsOpen ? 'gift-open' : ''}`}>
  <img
    src="/christmas-gifts.webp"
    alt="Four festive Christmas presents"
    className="gift-image"
    onClick={handleGiftClick}
    role="button"
    tabIndex={0}
    onKeyDown={(event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        handleGiftClick()
      }
    }}
  />
</div>
        </section>
        {createdCode && (
          <section className="wishlist-section">
            <div className="section-heading">
              <h2>🎄 Organiser's Dashboard 🎄</h2>
              <p>Manage your Secret Santa exchange in one place.</p>
            </div>

            <div className="wishlist-container">
              <h3>{exchangeName}</h3>
              <p><strong>Gift budget:</strong> ₹{exchangeBudget}</p>
              <p><strong>Invitation code:</strong> {createdCode}</p>

              <button
                className="primary-button"
                onClick={handleViewParticipants}
              >
                Refresh participants 👥
              </button>
              <button
  className="primary-button"
  onClick={handleGenerateMatches}
>
  🎁 Generate Secret Santa Matches
</button>

              <h3>Participants ({participantList.length})</h3>

              {participantList.length === 0 ? (
                <p>No participants loaded yet. Click Refresh participants.</p>
              ) : (
                <ul>
                  {participantList.map((person, index) => (
                    <li key={index}>{person.name}</li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}
          {currentParticipant && currentExchangeCode && (
          <section className="wishlist-section">
          <div className="section-heading">
  <h2>🎁 Participants' Dashboard</h2>
  <p>
  Welcome, {currentParticipant.charAt(0).toUpperCase() + currentParticipant.slice(1)}! You're participating in this exchange.
</p>
</div>

          <div className="wishlist-container">
            <div className="wishlist-container">
  <h3>🎁 Your Secret Santa Match</h3>
  <p>Ready to discover who you're buying a gift for?</p>

  <button
    className="primary-button"
    onClick={handleRevealMatch}
  >
    Reveal My Match 🎁
  </button>
</div>
            <h3>Your Gift Wishlist</h3>
<p>
  Add gift ideas you'd love to receive to help your Secret Santa choose.
</p>
            <input
              type="text"
              placeholder="Enter a gift idea..."
              value={wishlist}
              onChange={(event) => setWishlist(event.target.value)}
            />

            <button
              className="primary-button"
              onClick={handleAddWishlistItem}
            >
              Add to wishlist +
            </button>

            <ul>
              {wishlistItems.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            
            </ul>

            <div className="exclusion-section">
              <h3>Your Exclusions 🚫</h3>
<p>
  Enter someone you must not receive as your Secret Santa match.
</p>

              <input
                type="text"
                placeholder="Enter participant name"
                value={excludedName}
                onChange={(event) => setExcludedName(event.target.value)}
              />

              <button
                className="secondary-button"
                onClick={handleAddExclusion}
              >
                Add exclusion
              </button>

              {exclusionMessage && <p>{exclusionMessage}</p>}
              {savedExclusions.length > 0 && (
  <div>
    <h4>People you've excluded:</h4>
    <ul>
      {savedExclusions.map((name, index) => (
        <li key={index}>{name}</li>
      ))}
    </ul>
  </div>
)}
            </div>
          </div>
        </section>

        )}
      </main>

      <footer className="footer">
        <span>🎁 Secret Santa, Sorted.</span>
        <span>Made with a little festive magic ✨</span>
      </footer>

      {activeForm && (
        <div className="modal-backdrop" onClick={() => setActiveForm('')}>
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            <button
              className="modal-close"
              onClick={() => setActiveForm('')}
              aria-label="Close"
            >
              ×
            </button>

            <h2 style={{
  display: 'flex',
  alignItems: 'center',
  gap: '12px'
}}>
  <span>
    {activeForm === 'create' ? '🎄' : '🎁'}
  </span>

  {activeForm === 'create'
    ? 'Create an exchange'
    : 'Join an exchange'}
</h2>

            <p>
              {activeForm === 'create'
                ? 'We will help you set up your festive gift exchange.'
                : 'Enter the invitation code shared by your organiser.'}
            </p>


              {activeForm === 'create' && !createdCode && (
  <>
    <label htmlFor="exchange-name">Exchange name</label>
    <input
      id="exchange-name"
      placeholder="e.g. Christmas with friends"
      value={exchangeName}
      onChange={(event) => setExchangeName(event.target.value)}
    />

    <label htmlFor="exchange-budget">Gift budget (₹)</label>
    <input
      id="exchange-budget"
      type="number"
      min="1"
      placeholder="e.g. 500"
      value={exchangeBudget}
      onChange={(event) => setExchangeBudget(event.target.value)}
    />

    <button className="primary-button modal-submit" onClick={handleCreateExchange}>
      Create exchange →
    </button>
  </>
)}

{activeForm === 'create' && createdCode && (
  <div className="success-panel">
    <p><strong>Exchange name:</strong> {exchangeName}</p>
    <p><strong>Gift budget:</strong> ₹{exchangeBudget}</p>
    <p>Your invitation code:</p>
    <h2 className="invitation-code">{createdCode}</h2>

    <button
      className="primary-button modal-submit"
      onClick={() => {
        navigator.clipboard.writeText(createdCode)
        alert('Invitation code copied!')
      }}
    >
        Copy invitation code 📋
    </button>

    <button
      className="secondary-button modal-submit"
      onClick={handleViewParticipants}
    >
      View participants 👥
    </button>
    {showParticipants && (
  <div className="participant-list">
    <h3>👥 Participants ({participantList.length})</h3>

    {participantList.length === 0 ? (
      <p>No one has joined yet.</p>
    ) : (
      <ul>
        {participantList.map((person, index) => (
          <li key={index} style={{ textTransform: 'capitalize' }}>
  {person.name}
</li>
        ))}
      </ul>
    )}
  </div>
)}
  </div>
)}

{activeForm === 'join' && (
  <>
    <label htmlFor="participant-name">Your name</label>
    <input
      id="participant-name"
      type="text"
      placeholder="Enter your name"
      value={participantName}
      onChange={(event) => setParticipantName(event.target.value)}
    />

    <label htmlFor="join-code">Invitation code</label>
    <input
      id="join-code"
      type="text"
      placeholder="Enter your code"
      value={joinCode}
      onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
    />

    <button
      className="primary-button modal-submit"
      onClick={handleJoinExchange}
    >
      Join exchange →
    </button>

    {joinMessage && <p>{joinMessage}</p>}
  </>
)}

          </div>
        </div>
      )}
    </div>
  )
}

export default App
