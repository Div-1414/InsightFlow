import React from 'react';
import { useNavigate } from 'react-router-dom';
import './AdvisorGuide.css';

const SECTIONS = [
  { id: 'what-is', label: 'What is AI Business Advisor?' },
  { id: 'distinction', label: 'Advisor vs Ask AI' },
  { id: 'briefing', label: 'Executive Briefing' },
  { id: 'actions', label: "Today's Actions" },
  { id: 'risks', label: 'Risk Detection' },
  { id: 'opportunities', label: 'Growth Opportunities' },
  { id: 'decisions', label: 'Decision Support' },
  { id: 'whatif', label: 'What-If Simulator' },
  { id: 'askai', label: 'Ask AI' },
  { id: 'priority', label: 'Understanding Priority' },
  { id: 'confidence', label: 'Understanding Confidence' },
  { id: 'limitations', label: 'Limitations' },
];

const AdvisorGuide = () => {
  const navigate = useNavigate();

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="advisor-guide-root">

      {/* Header */}
      <div className="guide-header">
        <div>
          <h1><i className="fas fa-book-open text-primary me-3"></i>AI Business Advisor — User Guide</h1>
          <p className="text-muted mb-0 mt-1" style={{ fontSize: '0.92rem' }}>
            Everything you need to get the most out of your AI Business Advisor.
          </p>
        </div>
        <button className="guide-back-btn" onClick={() => navigate('/company/advisor')}>
          <i className="fas fa-arrow-left"></i> Back to AI Advisor
        </button>
      </div>

      <div className="guide-layout">

        {/* TOC Sidebar */}
        <nav className="guide-toc">
          <h6>Contents</h6>
          {SECTIONS.map(s => (
            <a key={s.id} href={`#${s.id}`} onClick={(e) => { e.preventDefault(); scrollTo(s.id); }}>
              {s.label}
            </a>
          ))}
        </nav>

        {/* Main content */}
        <div className="guide-content">

          {/* SECTION: What is */}
          <div className="guide-section" id="what-is">
            <h2><i className="fas fa-brain text-primary me-2"></i>What is AI Business Advisor?</h2>
            <p>
              The AI Business Advisor is a built-in intelligence layer that continuously analyses your InsightFlow
              business data — sales, inventory, purchase orders, treasury — and presents you with actionable
              insights, risk alerts, and growth opportunities.
            </p>
            <p>
              Unlike dashboards that simply display numbers, the Advisor interprets what those numbers mean for
              your business and tells you what deserves attention right now.
            </p>
            <div className="guide-note">
              <strong>Important:</strong> The AI Business Advisor uses only your own InsightFlow data.
              It does not connect to any external AI service, does not share your data with third parties,
              and does not require an internet connection beyond your normal InsightFlow access.
            </div>
          </div>

          {/* SECTION: Distinction */}
          <div className="guide-section" id="distinction">
            <h2><i className="fas fa-exchange-alt text-primary me-2"></i>Advisor vs Ask AI — What's the Difference?</h2>
            <p>
              The Advisor has two distinct modes that work together. Understanding the difference helps you
              get the most from each.
            </p>
            <div className="guide-distinction">
              <div className="guide-distinction-card advisor">
                <h5><i className="fas fa-bolt me-2"></i>Business Advisor</h5>
                <p>
                  Proactively scans your data and surfaces what matters most —
                  risks, opportunities, reorder needs, and priority actions.
                  You don't need to ask anything. It tells you what deserves your attention.
                </p>
              </div>
              <div className="guide-distinction-card askai">
                <h5><i className="fas fa-comments me-2"></i>Ask AI</h5>
                <p>
                  You ask a specific question and Ask AI investigates the available
                  business data to answer it. Best for "why?", "compare?",
                  "which?", and "how much?" questions.
                </p>
              </div>
            </div>
            <div className="guide-warning">
              Ask AI is an <strong>investigative tool only</strong>. It cannot create, cancel, or modify
              records. To take action, use the appropriate module (Purchases, Inventory, Sales, etc.).
            </div>
          </div>

          {/* SECTION: Briefing */}
          <div className="guide-section" id="briefing">
            <h2><i className="fas fa-bolt text-warning me-2"></i>Executive Briefing</h2>
            <p>
              The Executive Briefing is the Advisor's opening summary. Every time you open the Business Advisor,
              it generates a fresh briefing that gives you:
            </p>
            <ul>
              <li>Yesterday's revenue performance</li>
              <li>Current business health score</li>
              <li>Number of detected risks and opportunities</li>
              <li>A plain-English summary of what's happening in your business today</li>
            </ul>
            <p>
              The briefing is designed to be read in under 30 seconds. It gives you situational awareness
              before you dive into the detail tabs.
            </p>
          </div>

          {/* SECTION: Actions */}
          <div className="guide-section" id="actions">
            <h2><i className="fas fa-check-circle text-success me-2"></i>Today's Actions</h2>
            <p>
              Today's Actions lists the specific steps your AI Advisor recommends you take today. These are
              concrete, prioritised tasks derived from your current inventory levels, sales trends, and
              purchase order status.
            </p>
            <p>
              Each action card shows:
            </p>
            <ul>
              <li><strong>What to do</strong> — the recommended action</li>
              <li><strong>Why it matters</strong> — the business impact if ignored</li>
              <li><strong>Priority level</strong> — calculated from urgency and impact</li>
            </ul>
            <p>
              You can dismiss actions that are no longer relevant. Dismissed actions are hidden until the
              underlying data changes significantly.
            </p>
          </div>

          {/* SECTION: Risks */}
          <div className="guide-section" id="risks">
            <h2><i className="fas fa-shield-alt text-danger me-2"></i>Risk Detection</h2>
            <p>
              The Risk Detection tab surfaces data-driven risk alerts. The Advisor currently detects:
            </p>
            <ul>
              <li><strong>Excess stock over purchasing</strong> — products being over-ordered relative to actual demand</li>
              <li><strong>Stockout with pending PO</strong> — products running out of stock with a purchase order already placed but not yet received</li>
              <li><strong>Cashflow crunch risk</strong> — treasury balance falling near or below configured thresholds</li>
            </ul>
            <p>
              Each risk card shows the specific evidence behind it, a confidence level, a "Why This Matters"
              explanation panel, and a recommendation.
            </p>
            <div className="guide-note">
              Expanding "Why This Matters" shows the data reasoning that led to this risk being flagged.
              The Advisor uses language like "the available data indicates" rather than claiming definitive
              causation where the data doesn't fully prove it.
            </div>
          </div>

          {/* SECTION: Opportunities */}
          <div className="guide-section" id="opportunities">
            <h2><i className="fas fa-rocket text-success me-2"></i>Growth Opportunities</h2>
            <p>
              Growth Opportunities are positive signals in your data — situations where a proactive action
              could meaningfully increase revenue or efficiency. Like risks, opportunities are prioritised
              by estimated business impact.
            </p>
            <p>
              Examples of opportunities the Advisor may surface:
            </p>
            <ul>
              <li>Fast-moving products with high reorder potential</li>
              <li>Customer segments showing increased purchasing activity</li>
              <li>Seasonal demand patterns that suggest proactive stocking</li>
            </ul>
          </div>

          {/* SECTION: Decisions */}
          <div className="guide-section" id="decisions">
            <h2><i className="fas fa-balance-scale text-info me-2"></i>Decision Support</h2>
            <p>
              The Decision Support tab helps you make specific inventory reorder decisions. For each product,
              it evaluates:
            </p>
            <ul>
              <li>Current stock level vs demand</li>
              <li>Whether a pending Purchase Order already covers the need</li>
              <li>Whether reordering, reviewing an existing PO, or taking no action is recommended</li>
              <li>A suggested reorder quantity based on demand patterns</li>
            </ul>
            <p>
              The five decision types are: <strong>Reorder</strong>, <strong>Review PO</strong>,
              <strong>PO Covers</strong>, <strong>No Action</strong>, and <strong>Insufficient Data</strong>.
            </p>
            <div className="guide-note">
              Decision Support is aware of your existing Purchase Orders. If a PO is already pending for
              a low-stock product, it will tell you rather than blindly recommending another order.
            </div>
          </div>

          {/* SECTION: What-If */}
          <div className="guide-section" id="whatif">
            <h2><i className="fas fa-sliders-h text-purple me-2"></i>What-If Simulator</h2>
            <p>
              The What-If Simulator lets you model hypothetical scenarios: what would happen to your revenue
              and profit if you changed your pricing, marketing spend, or sales volume?
            </p>
            <p>
              Simply adjust the sliders and the Advisor calculates the projected impact based on your
              current business baseline. Results are estimates — they are directional indicators, not
              guaranteed forecasts.
            </p>
          </div>

          {/* SECTION: Ask AI */}
          <div className="guide-section" id="askai">
            <h2><i className="fas fa-comment-dots text-primary me-2"></i>Ask AI</h2>
            <p>
              Ask AI is a conversational business investigation tool. You type a question in plain English
              and it queries your InsightFlow data to answer it. Unlike the proactive Advisor tabs,
              Ask AI responds to your specific questions.
            </p>
            <p><strong>What you can ask:</strong></p>

            <div className="guide-examples">
              <h6>Sales & Revenue</h6>
              <div className="example-q">Why did sales decrease?</div>
              <div className="example-q">Compare this month with last month</div>
              <div className="example-q">Show today's sales</div>
            </div>

            <div className="guide-examples mt-3">
              <h6>Products & Inventory</h6>
              <div className="example-q">Which products generate the most revenue?</div>
              <div className="example-q">Which products are overstocked?</div>
              <div className="example-q">How much inventory is tied up in capital?</div>
              <div className="example-q">Which products are low in stock?</div>
            </div>

            <div className="guide-examples mt-3">
              <h6>Customers</h6>
              <div className="example-q">Which customers generate the most revenue?</div>
              <div className="example-q">Which customers have stopped purchasing?</div>
            </div>

            <div className="guide-examples mt-3">
              <h6>Suppliers & Purchase Orders</h6>
              <div className="example-q">Which suppliers have pending Purchase Orders?</div>
              <div className="example-q">How much is committed to pending POs?</div>
            </div>

            <p className="mt-3">
              <strong>Follow-up questions:</strong> Ask AI remembers the context of your previous question
              within your current session. You can ask follow-up questions like:
            </p>
            <div className="guide-examples">
              <div className="example-q">Why did sales decrease?</div>
              <div className="example-q">Which products caused it? <em className="text-muted">(Ask AI resolves "it" from the previous answer)</em></div>
            </div>
            <div className="guide-note">
              Follow-up context is session-only. It is not saved when you leave the page.
            </div>
            <div className="guide-warning">
              <strong>Ask AI will not perform actions.</strong> If you ask it to "cancel my PO" or "create
              an order", it will politely redirect you to the appropriate module.
            </div>
          </div>

          {/* SECTION: Priority */}
          <div className="guide-section" id="priority">
            <h2><i className="fas fa-sort-amount-down text-warning me-2"></i>Understanding Priority</h2>
            <p>
              Every recommendation in the Business Advisor has a priority score (0–100). Priority is
              calculated from two factors:
            </p>
            <ul>
              <li><strong>Severity</strong> — how serious is the underlying issue?</li>
              <li><strong>Urgency</strong> — how time-sensitive is the required action?</li>
            </ul>
            <p>
              High-priority items (score 70+) typically require action within 24–48 hours. Medium-priority
              items (40–70) require attention this week. Low-priority items are informational.
            </p>
          </div>

          {/* SECTION: Confidence */}
          <div className="guide-section" id="confidence">
            <h2><i className="fas fa-check-double text-success me-2"></i>Understanding Confidence</h2>
            <p>
              Confidence indicates how much data was available to make the analysis reliable:
            </p>
            <ul>
              <li><strong>High</strong> — 30+ days of data with significant transaction volume</li>
              <li><strong>Medium</strong> — limited history (14–30 days) or smaller sample size</li>
              <li><strong>Low</strong> — insufficient history for reliable analysis</li>
            </ul>
            <p>
              A low confidence level does not mean the answer is wrong — it means the available data is
              limited and you should treat the result as directional rather than definitive.
            </p>
          </div>

          {/* SECTION: Limitations */}
          <div className="guide-section" id="limitations">
            <h2><i className="fas fa-exclamation-circle text-muted me-2"></i>Limitations</h2>
            <ul>
              <li>
                <strong>Association vs causation:</strong> When Ask AI says "the largest contributing
                factor appears to be X", it is identifying correlation in the data, not proving that X
                caused the outcome. Business outcomes often have multiple causes that data alone cannot
                fully capture.
              </li>
              <li>
                <strong>Data quality:</strong> Results are only as good as the data entered into InsightFlow.
                Ensure sales are marked as completed, cost prices are accurate, and reorder levels are set.
              </li>
              <li>
                <strong>No external AI:</strong> The Advisor and Ask AI are fully deterministic — they do
                not use any external AI model (OpenAI, Gemini, Claude, etc.). All analysis is calculated
                directly from your InsightFlow data.
              </li>
              <li>
                <strong>UTC timezone:</strong> All time-based calculations use UTC. "Today" means today
                in UTC, which may differ from your local date by a few hours.
              </li>
              <li>
                <strong>Completed sales only:</strong> Revenue calculations use only sales marked as
                "Completed". Draft, cancelled, and returned sales are excluded.
              </li>
              <li>
                <strong>Read-only:</strong> Neither the Advisor nor Ask AI can create, modify, or delete
                records of any kind.
              </li>
            </ul>
          </div>

          {/* Footer */}
          <div className="guide-footer">
            <button className="guide-back-btn" onClick={() => navigate('/company/advisor')}>
              <i className="fas fa-arrow-left"></i> Back to AI Advisor
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};

export default AdvisorGuide;
