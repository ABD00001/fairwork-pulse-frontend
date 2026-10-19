import Link from "next/link";



const benefits = [

  {

    icon: "▣",

    color: "blue",

    title: "Speak Freely",

    description:

      "Share your workplace experience anonymously without publicly revealing your identity.",

  },

  {

    icon: "♡",

    color: "cyan",

    title: "Check In",

    description:

      "Record simple workplace indicators including workload, shift pressure and work-life balance.",

  },

  {

    icon: "↗",

    color: "green",

    title: "See Change",

    description:

      "Explore aggregated workplace trends and see how employers respond to employee feedback.",

  },

];



const steps = [

  {

    icon: "☑",

    title: "Check In",

    description: "Record how work is feeling.",

  },

  {

    icon: "➤",

    title: "Share",

    description: "Submit anonymous workplace feedback.",

  },

  {

    icon: "◉",

    title: "Listen",

    description: "Employers see feedback and workplace trends.",

  },

  {

    icon: "✧",

    title: "Improve",

    description: "Feedback helps identify areas that need attention.",

  },

];



const privacyFeatures = [

  {

    icon: "◉",

    title: "Anonymous by design",

    description:

      "Employee identity is not publicly attached to workplace reviews.",

  },

  {

    icon: "▥",

    title: "Aggregated insights",

    description:

      "Workplace wellbeing information is shown as overall trends rather than exposing individual employee responses.",

  },

  {

    icon: "▣",

    title: "Responsible feedback",

    description:

      "Reviews are screened and moderated to encourage constructive workplace discussion.",

  },

];



function Brand() {

  return (

    <Link href="/" className="brand">

      <span className="brand-icon">⌁</span>

      FairWork<span>Pulse</span>

    </Link>

  );

}



function AnalyticsPreview() {

  return (

    <div className="preview-wrap">

      <div className="float-note note-top">

        <span className="note-dot">✓</span>

        <div>

          <b>Employer Responded</b>

          <small>2 min ago · replies</small>

        </div>

      </div>



      <div className="preview-card">

        <div className="preview-title">

          <div>

            <b>Workplace Pulse</b>

            <small>Aggregated · Last 6 weeks</small>

          </div>

          <span className="positive">Positive</span>

        </div>



        <div className="chart">

          <svg

            viewBox="0 0 420 105"

            preserveAspectRatio="none"

            role="img"

            aria-label="Illustrative workplace wellbeing trend"

          >

            <path

              d="M10 84 C38 84 45 64 80 66 S132 86 165 73 S196 49 223 52 S266 70 297 53 S335 27 358 30 S392 15 410 18 L410 105 L10 105 Z"

              fill="#dfe5fb"

            />

            <path

              d="M10 84 C38 84 45 64 80 66 S132 86 165 73 S196 49 223 52 S266 70 297 53 S335 27 358 30 S392 15 410 18"

              fill="none"

              stroke="#4861d6"

              strokeWidth="2.5"

            />

            {[

              [10, 84],

              [80, 66],

              [145, 76],

              [223, 52],

              [288, 58],

              [358, 30],

              [410, 18],

            ].map(([cx, cy], index) => (

              <circle

                key={index}

                cx={cx}

                cy={cy}

                r="3.8"

                fill="white"

                stroke="#4861d6"

                strokeWidth="2"

              />

            ))}

          </svg>

        </div>



        <div className="metrics">

          <div className="metric">

            <small>Workload</small>

            <b className="green-text">Manageable</b>

            <div className="bar">

              <span className="green-bar" />

            </div>

          </div>



          <div className="metric">

            <small>Shift Pressure</small>

            <b className="orange-text">Moderate</b>

            <div className="bar">

              <span className="orange-bar" />

            </div>

          </div>

        </div>



        <div className="mini-review">

          <div>

            <span className="stars">★★★★☆</span>

            <small>Anonymous Employee · 2d</small>

          </div>

          <p>

            &ldquo;Supportive team environment, though weekend shifts can get

            busy.&rdquo;

          </p>

          <strong>↪ Employer Responded</strong>

        </div>

      </div>



      <div className="float-note note-bottom">

        <span className="note-dot aqua">⌁</span>

        <div>

          <b>Work-Life Balance</b>

          <small className="green-text">Good</small>

        </div>

      </div>

    </div>

  );

}



export default function Home() {

  return (

    <main>

      {/* Navigation */}

      <header className="header">

        <div className="container header-inner">

          <Brand />



          <nav aria-label="Main navigation">

            <a href="#features">Features</a>

            <a href="#how-it-works">How it works</a>

            <a href="#privacy">Privacy</a>

          </nav>



          <Link href="/Login" className="sign-in">

            Sign In →

          </Link>

        </div>

      </header>



      {/* Hero */}

      <section className="hero">

        <div className="container hero-grid">

          <div className="hero-copy">

            <span className="eyebrow">

              ✧ Anonymous · Private · Workplace-focused

            </span>



            <h1>

              Your Voice. Your Workplace.{" "}

              <span>Better Together.</span>

            </h1>



            <p>

              Share workplace experiences anonymously, check in on how work is

              affecting you, and help build healthier and more transparent

              workplaces.

            </p>



            <div className="actions">

              <Link href="/Login" className="btn primary">

                Share Your Experience →

              </Link>



              <a href="#how-it-works" className="btn secondary">

                See How It Works

              </a>

            </div>



            <div className="assurance">

              <span className="green-text">✓</span>{" "}

              Designed with privacy and anonymity at its core.

            </div>

          </div>



          <AnalyticsPreview />

        </div>

      </section>



      {/* Benefits */}

      <section id="features" className="section">

        <div className="container">

          <h2>

            A better way to understand the

            <br className="desktop" /> workplace

          </h2>



          <div className="benefits">

            {benefits.map((benefit) => (

              <article className="benefit" key={benefit.title}>

                <div className={`circle ${benefit.color}`}>

                  {benefit.icon}

                </div>

                <h3>{benefit.title}</h3>

                <p>{benefit.description}</p>

              </article>

            ))}

          </div>

        </div>

      </section>



      {/* How it works */}

      <section id="how-it-works" className="section how">

        <div className="container">

          <h2>How FairWork Pulse works</h2>



          <div className="steps">

            {steps.map((step, index) => (

              <div className="step-holder" key={step.title}>

                <article className="step">

                  <div className="step-head">

                    <span className="circle blue">{step.icon}</span>

                    <span>0{index + 1}</span>

                  </div>



                  <h3>{step.title}</h3>

                  <p>{step.description}</p>

                </article>



                {index < steps.length - 1 && (

                  <span className="step-arrow">→</span>

                )}

              </div>

            ))}

          </div>

        </div>

      </section>



      {/* Privacy */}

      <section id="privacy" className="privacy-section">

        <div className="container">

          <div className="privacy-panel">

            <div className="privacy-intro">

              <span className="privacy-tag">✓ Privacy first</span>



              <h2>Your privacy comes first.</h2>



              <p>

                FairWork Pulse is designed to minimise personal information

                and protect anonymous participation, so you can share honestly

                and with confidence.

              </p>



              <div className="protected">

                <span className="protected-icon">♢</span>

                <div>

                  <b>Protected &amp; anonymous</b>

                  <small>

                    Privacy-conscious submissions, no public identity.

                  </small>

                </div>

              </div>

            </div>



            <div className="privacy-list">

              {privacyFeatures.map((feature) => (

                <div className="privacy-item" key={feature.title}>

                  <span className="circle blue">{feature.icon}</span>

                  <div>

                    <b>{feature.title}</b>

                    <small>{feature.description}</small>

                  </div>

                </div>

              ))}

            </div>

          </div>

        </div>

      </section>



      {/* Call to action */}

      <section className="cta-section">

        <div className="container">

          <div className="cta">

            <h2>Ready to make your voice count?</h2>



            <p>

              Join FairWork Pulse and help create a more transparent workplace.

            </p>



            <div className="actions">

              <Link href="/Login" className="btn white">

                Create Employee Account

              </Link>



              <Link href="/Login" className="btn outline">

                Employer Sign In

              </Link>

            </div>

          </div>

        </div>

      </section>



      {/* Footer */}

      <footer>

        <div className="container footer-inner">

          <Brand />

          <small>© FairWork Pulse</small>

        </div>

      </footer>

    </main>

  );

}