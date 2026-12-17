
import { useState } from 'react'
import './App.css'

function App() {
  const [activeForm, setActiveForm] = useState('')

  return (
    <div className="app">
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

          <div className="gift-illustration">
            <div className="gift-glow"></div>
            <div className="gift-box">
              <div className="gift-lid"></div>
              <div className="gift-ribbon"></div>
              <div className="gift-bow">🎀</div>
            </div>
            <div className="gift-sparkle sparkle-one">✦</div>
            <div className="gift-sparkle sparkle-two">✧</div>
            <div className="gift-sparkle sparkle-three">❄</div>
          </div>
        </section>

        <section className="steps-section" id="how-it-works">
          <div className="section-heading">
            <span className="eyebrow">THE FESTIVE FUN STARTS HERE</span>
            <h2>Three steps. Endless surprises.</h2>
            <p>Organising your gift exchange has never been easier.</p>
          </div>

          <div className="steps-grid">
            <article className="step-card">
              <span className="step-icon">🎄</span>
              <span className="step-number">01</span>
              <h3>Create your exchange</h3>
              <p>Set a name, choose your gift budget and invite your friends.</p>
            </article>

            <article className="step-card">
              <span className="step-icon">🎁</span>
              <span className="step-number">02</span>
              <h3>Get your assignment</h3>
              <p>Everyone gets a secret recipient. No peeking at anyone else's!</p>
            </article>

            <article className="step-card">
              <span className="step-icon">💌</span>
              <span className="step-number">03</span>
              <h3>Share the joy</h3>
              <p>Check your wishlist, find the perfect gift and spread some cheer.</p>
            </article>
          </div>
        </section>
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

            <span className="modal-icon">
              {activeForm === 'create' ? '🎄' : '🎁'}
            </span>

            <h2>
              {activeForm === 'create'
                ? 'Create an exchange'
                : 'Join an exchange'}
            </h2>

            <p>
              {activeForm === 'create'
                ? 'We will help you set up your festive gift exchange.'
                : 'Enter the invitation code shared by your organiser.'}
            </p>

            {activeForm === 'create' ? (
              <>
                <label htmlFor="exchange-name">Exchange name</label>
                <input
                  id="exchange-name"
                  placeholder="e.g. Christmas with friends"
                />
                <label htmlFor="exchange-budget">Gift budget (₹)</label>
                <input
                  id="exchange-budget"
                  type="number"
                  min="1"
                  placeholder="e.g. 500"
                />
              </>
            ) : (
              <>
                <label htmlFor="join-code">Invitation code</label>
                <input id="join-code" placeholder="Enter your exchange code" />
              </>
            )}

            <button
              className="primary-button modal-submit"
              onClick={() => alert('This feature is coming soon!')}
            >
              Continue <span>→</span>
            </button>

            <p className="modal-note">
              This is an early preview. Exchange creation and joining will be
              connected in the next development steps.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
