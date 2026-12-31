import { useNavigate } from "react-router-dom";
import Button from "../components/common/Button";
import Card from "../components/common/Card";

const steps = [
  {
    number: "01",
    title: "Explore farm essentials",
    description:
      "Browse listings, search by product name, filter by category, and open a product to review its details."
  },
  {
    number: "02",
    title: "Create an account",
    description:
      "Register or log in to access the buyer and seller features available in FARM-TECH."
  },
  {
    number: "03",
    title: "Buy or manage listings",
    description:
      "Place an order as a buyer, or create and manage your own product listings as a seller."
  }
];

const highlights = [
  ["search", "Farm marketplace", "Find products by category"],
  ["category", "Seller tools", "Manage your listings"],
  ["details", "Order history", "Review your purchases"]
];

function HighlightIcon({ name }) {
  const paths = {
    search: (
      <>
        <circle cx="10.8" cy="10.8" r="6.8" />
        <path d="m16 16 4.5 4.5" />
      </>
    ),
    details: (
      <>
        <rect x="4" y="3.5" width="16" height="17" rx="2" />
        <path d="M8 8h8M8 12h8M8 16h5" />
      </>
    ),
    category: (
      <>
        <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
      </>
    )
  };

  return (
    <svg
      aria-hidden="true"
      className="landing-highlight-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

function HomePage() {
  const navigate = useNavigate();

  return (
    <div className="landing-page">
      <section className="farm-hero" aria-labelledby="home-title">
        <img
          className="farm-photo"
          src={`${import.meta.env.BASE_URL}assets/home-hero.webp`}
          alt="Farmer using a smartphone in a maize field at sunset"
          fetchPriority="high"
        />
        <div className="landing-hero-copy">
          <p className="farm-kicker">
            <img src={`${import.meta.env.BASE_URL}assets/farm-tech-logo.svg`} alt="" width="25" height="25" />
            Smart Agriculture Platform
          </p>
          <h1 id="home-title">Connect. Farm. <span>Grow.</span></h1>
          <p className="landing-hero-description">
            Find seeds, tools and fresh produce, or list your own farm products for sale.
          </p>
          <div className="landing-actions">
            <Button className="landing-button" onClick={() => navigate("/marketplace")}>
              Explore Marketplace <span aria-hidden="true">&rarr;</span>
            </Button>
            <a className="btn btn-secondary landing-button" href="#capabilities">
              Learn More <span aria-hidden="true">&darr;</span>
            </a>
          </div>
        </div>
        <ul className="farm-highlights">
          {highlights.map(([icon, title, description]) => (
            <li key={icon}>
              <HighlightIcon name={icon} />
              <div><strong>{title}</strong>{description}</div>
            </li>
          ))}
        </ul>
      </section>

      <section id="capabilities" className="landing-section landing-section--light" aria-labelledby="how-title">
        <div className="landing-section-heading">
          <p className="landing-eyebrow landing-eyebrow--dark">How it works</p>
          <h2 id="how-title">A simple place to get started</h2>
          <p>Explore the marketplace, then use the tools that fit what you need to do.</p>
        </div>
        <div className="landing-step-grid">
          {steps.map((step) => (
            <Card className="landing-card landing-step-card" key={step.number}>
              <span className="landing-step-number">{step.number}</span>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="landing-final-cta" aria-labelledby="landing-cta-title">
        <div>
          <p className="landing-eyebrow">Your next step starts here</p>
          <h2 id="landing-cta-title">Explore what&apos;s listed for your farm.</h2>
          <p>Visit the marketplace or create an account to get started.</p>
        </div>
        <div className="landing-actions landing-actions--final">
          <Button
            className="landing-button"
            onClick={() => navigate("/marketplace")}
          >
            Explore marketplace
            <span aria-hidden="true">→</span>
          </Button>
          <Button
            className="landing-button"
            variant="secondary"
            onClick={() => navigate("/register")}
          >
            Create an account
          </Button>
        </div>
      </section>
    </div>
  );
}

export default HomePage;
