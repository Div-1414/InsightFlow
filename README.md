# InsightFlow

## AI-Powered Business Intelligence & Inventory Management SaaS Platform

InsightFlow is a full-stack, multi-tenant SaaS platform built to help businesses manage their **inventory, sales, purchases, customers, suppliers, warehouses, treasury, reports, analytics, notifications, subscriptions, and business insights** from one centralized system.

The project combines a **React + Vite frontend**, **Django + Django REST Framework backend**, **WebSockets/Django Channels**, **Redis**, **Docker**, **SMTP-based automated emails**, and **Python data/ML technologies**.

---

## 📌 Project Overview

InsightFlow is designed around two main levels:

### Platform Owner

The Platform Owner manages the SaaS platform itself:

- Company management
- Company activation, suspension, and status control
- Pricing plans
- Subscription management
- Payment management
- Revenue monitoring
- Platform reports
- Contact/inquiry management
- Broadcasts
- Support management
- Platform notifications
- Company monitoring

### Company Dashboard

Each company receives its own business environment for managing:

- Products
- Categories
- Suppliers
- Customers
- Sales
- Invoices
- Purchase Orders
- Warehouses
- Stock
- Warehouse transfers
- Treasury
- Reports
- Analytics
- Business insights
- Notifications
- Team/users
- Company settings
- Branding

---

# 🚀 Key Features

## 🏢 Multi-Tenant SaaS

InsightFlow follows a company-aware SaaS architecture.

Business data is scoped to the appropriate company so that different companies can independently manage their:

- Customers
- Suppliers
- Products
- Sales
- Purchases
- Warehouses
- Inventory
- Treasury
- Reports
- Notifications

The platform also separates Platform Owner functionality from company-level functionality.

---

# 📦 Inventory Management

The Inventory module manages the complete product and stock workflow.

### Products

- Product creation and management
- Product categories
- Product codes
- Supplier association
- Stock quantities
- Product searching
- Category-based filtering

### Suppliers

- Supplier management
- Supplier ID/code
- Supplier contact information
- Supplier-product association
- Supplier-specific purchasing

### Warehouses

- Warehouse management
- Warehouse stock
- Stock movements
- Warehouse transfers
- Stock tracking

### Purchase Orders

- Supplier selection
- Searchable supplier selection
- Product selection
- Supplier-based product filtering
- Category-based product filtering
- Purchase order creation
- Receive Goods workflow
- Warehouse integration
- Inventory updates

---

# 👥 Customer Management

InsightFlow supports B2B customer records.

Customer information includes:

- Business Name
- Email
- Phone Number
- Billing Address
- Contact Person / Business Owner
- GST Number
- Active/Inactive status

### GST Validation

GST numbers are unique within a company rather than globally.

For example:

```text
Company A
GST: 24ABCDE1234F1Z5
→ Accepted

Company A
GST: 24ABCDE1234F1Z5
→ Rejected as duplicate

Company B
GST: 24ABCDE1234F1Z5
→ Accepted
```

This allows separate companies to maintain their own customer records without unnecessary cross-company restrictions.

---

# 💰 Sales & Invoicing

The Sales module manages sales transactions and invoices.

Features include:

- Searchable customer selection
- Business-name based customer search
- Customer contact information
- GST information
- Product selection
- Category filtering
- Quantity management
- Warehouse selection
- Invoice generation
- Customer information on invoices
- Stock updates
- Sales history

Instead of using a large customer dropdown, InsightFlow provides a reusable searchable selection dialog.

---

# 🔎 Scalable Entity Selection

Large dropdowns become difficult to use as the number of customers, suppliers, and products grows.

InsightFlow therefore uses reusable searchable selection dialogs.

The system supports:

- Server-side search
- Debounced search
- Pagination
- Loading states
- Empty states
- Selection handling
- Responsive UI
- Glassmorphism styling

This approach is used for:

- Customers
- Suppliers
- Products

---

# 📊 Business Intelligence & Analytics

InsightFlow contains a Business Intelligence layer for analyzing business data.

Analytics capabilities include:

- KPI dashboards
- Revenue analysis
- Sales analysis
- Inventory analysis
- Business performance metrics
- Customer-related analysis
- Business health scoring
- Data visualization
- Forecasting
- Anomaly detection
- Business insights

Analytics availability is controlled by subscription and feature access.

---

# 🤖 AI Business Advisor

The project includes a Business Advisor area intended to provide higher-level insights from company data.

It is designed to help users understand:

- Important business trends
- Performance changes
- Potential issues
- Unusual activity
- Areas that may require attention

The Business Advisor is part of the project's ongoing AI and analytics development.

---

# 📈 Forecasting

The analytics layer uses Python data and machine-learning technologies for forecasting-related functionality.

Technologies include:

- Pandas
- NumPy
- SciPy
- Scikit-learn

Historical business data can be analyzed to identify trends and support future estimates.

---

# 🚨 Anomaly Detection

InsightFlow includes anomaly-detection functionality for identifying unusual business patterns.

Examples include:

- Revenue drops
- Unusual sales spikes
- Inventory abnormalities
- Other unusual patterns in business data

---

# 💵 Business Treasury

The Treasury module acts as an internal cash ledger.

It tracks:

- Opening balance
- Cash inflows
- Cash outflows
- Current balance
- Net cash movement
- Transaction history
- Transaction categories
- Transaction types
- Treasury reports
- Passbook/PDF functionality

The main balance calculation is:

```text
Opening Balance
      +
Total Cash In
      -
Total Cash Out
      =
Current Balance
```

---

# 📑 Reports

InsightFlow provides reporting functionality for business operations.

Reports can contain information related to:

- Sales
- Inventory
- Customers
- Business performance
- Financial information
- Treasury
- Platform operations

Report access is controlled by permissions and subscription features.

---

# 🔔 Notification System

InsightFlow includes an in-app notification system supporting:

- In-app notifications
- Notification history
- Notification templates
- Notification actions
- Real-time notifications
- Company notifications
- Platform notifications

## Real-Time Notifications

The application uses **Django Channels and WebSockets** for real-time communication.

The architecture uses WebSocket groups to route events to the appropriate users.

Conceptually:

```text
Platform Owner
     │
     └── Platform Notifications


Company A
     │
     └── Company A Notifications


Company B
     │
     └── Company B Notifications
```

Tenant-aware notification routing is used so company notifications remain within their intended company environment.

---

# 📧 Automated Email System

InsightFlow includes an automated email system for transactional and account-related communication.

Examples include:

- Welcome emails
- Account activation emails
- Account deactivation emails
- Account suspension emails
- Other system-generated emails

The system uses **SMTP (Simple Mail Transfer Protocol)** for email delivery.

## SMTP Flow

```text
User / Platform Action
        │
        ▼
Django Backend
        │
        ▼
Email Service
        │
        ▼
SMTP Server
        │
        ▼
Recipient Email Provider
        │
        ▼
User Inbox
```

Django reads the SMTP configuration from environment variables.

Typical configuration:

```env
EMAIL_HOST=
EMAIL_PORT=
EMAIL_USE_TLS=
EMAIL_HOST_USER=
EMAIL_HOST_PASSWORD=
DEFAULT_FROM_EMAIL=
```

### SMTP Security

Real SMTP credentials must never be committed to GitHub.

The repository therefore provides configuration templates such as:

```text
backend/.env.example
frontend/.env.example
```

The actual `.env` files remain local and are excluded by `.gitignore`.

---

# 🐳 Docker

Docker is used to provide a consistent application environment and to support the services required by the project.

The repository contains:

```text
Dockerfile
docker-compose.yml
```

## Start with Docker Compose

From the project root:

```bash
docker-compose up --build
```

Run in the background:

```bash
docker-compose up -d --build
```

Stop services:

```bash
docker-compose down
```

## Simplified Architecture

```text
                    ┌─────────────────────┐
                    │    React Frontend   │
                    │       Vite SPA      │
                    └──────────┬──────────┘
                               │
                          HTTP / REST
                               │
                    ┌──────────▼──────────┐
                    │    Django Backend   │
                    │    REST API         │
                    └───────┬───────┬─────┘
                            │       │
                    ┌───────▼───┐ ┌─▼──────────────┐
                    │ Database  │ │ Redis / Async  │
                    │           │ │ / WebSockets   │
                    └───────────┘ └───────┬────────┘
                                          │
                                   ┌──────▼──────┐
                                   │ SMTP Server │
                                   └─────────────┘
```

Docker makes it easier to reproduce the required development/service environment.

---

# 🔌 WebSockets & Real-Time Communication

The backend uses **Django Channels and WebSockets** for real-time functionality.

General flow:

```text
React Frontend
      │
      │ WebSocket
      ▼
Django Channels
      │
      ▼
WebSocket Groups
      │
      ▼
Target Users
```

The primary use case is real-time notification delivery.

---

# 🔐 Authentication & Authorization

InsightFlow includes authentication and role/permission-based access control.

The platform separates access for:

- Platform Owner
- Company Administrator
- Company employees/users
- Other permitted roles

Feature access is also controlled according to the company's subscription plan.

Examples include:

```text
Core / Inventory Access
Analytics Access
Business Suite Access
```

---

# 💳 Subscription Management

The SaaS platform includes subscription management for companies.

Supported concepts include:

- Pricing plans
- Company subscriptions
- Trial subscriptions
- Active subscriptions
- Expired subscriptions
- Suspended companies
- Subscription feature flags
- Inventory access
- Analytics access
- Business Suite access
- Payment status
- Platform-side subscription management

Subscription access determines which platform modules are available to each company.

---

# 🎨 Branding & Company Settings

Company-level configuration includes:

- Company profile
- Business settings
- Company branding
- Primary/secondary colors
- Company tagline
- Currency
- Invoice prefix
- Invoice configuration

The platform also includes platform-level branding.

---

# 🌐 Landing Website

InsightFlow includes a public-facing website with areas such as:

- Landing Page
- About
- Services
- Pricing
- Contact

The Contact section can create inquiries that are handled by the platform administration side.

---

# 🧰 Technology Stack

### Frontend

- React.js
- JavaScript
- Vite
- Bootstrap
- Custom CSS
- Axios
- React Router
- WebSockets

### Backend

- Python
- Django
- Django REST Framework
- Django Channels
- REST APIs
- WebSockets
- Celery-related asynchronous processing

### Data & Machine Learning

- Pandas
- NumPy
- SciPy
- Scikit-learn

### Infrastructure

- Docker
- Docker Compose
- Redis
- SMTP

### Database

The current development configuration uses:

```text
SQLite
```

The backend uses Django ORM and can be configured for other supported database environments through Django settings and environment variables.

---

# 📁 Project Structure

```text
InsightFlow/
│
├── backend/
│   ├── accounts/          # Users, companies, plans & subscriptions
│   ├── analytics/         # Analytics & business intelligence
│   ├── branding/          # Branding functionality
│   ├── common/            # Shared backend functionality
│   ├── config/             # Django project configuration
│   ├── emails/             # Automated email system
│   ├── inventory/          # Products, suppliers, warehouses & purchases
│   ├── notifications/      # Notifications & WebSockets
│   ├── reports/            # Reporting functionality
│   ├── sales/              # Customers, sales & invoices
│   ├── support/            # Support functionality
│   ├── website/            # Public website & inquiries
│   ├── scripts/            # Development/setup utilities
│   ├── manage.py
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   └── utils/
│   ├── package.json
│   ├── package-lock.json
│   ├── Dockerfile
│   └── .env.example
│
├── docker-compose.yml
├── migrate_subscriptions.py
├── LICENSE
├── README.md
└── .gitignore
```

---

# ⚙️ Local Development Setup

## Requirements

Install:

- Python 3.x
- Node.js
- npm
- Git
- Docker Desktop

---

## 1. Clone the Repository

```bash
git clone https://github.com/Div-1414/InsightFlow.git
cd InsightFlow
```

---

## 2. Backend Setup

```bash
cd backend
```

Create a virtual environment.

### Windows

```powershell
python -m venv venv
venv\Scriptsctivate
```

### macOS / Linux

```bash
python3 -m venv venv
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

---

## 3. Configure Backend Environment

Create your local environment file from:

```text
backend/.env.example
```

Windows:

```powershell
copy .env.example .env
```

macOS/Linux:

```bash
cp .env.example .env
```

Configure the required values.

For SMTP:

```env
EMAIL_HOST=your-smtp-host
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your-email@example.com
EMAIL_HOST_PASSWORD=your-smtp-password
DEFAULT_FROM_EMAIL=your-email@example.com
```

Never commit the real `.env` file.

---

## 4. Run Database Migrations

From the `backend` directory:

```bash
python manage.py migrate
```

---

## 5. Start the Backend

```bash
python manage.py runserver
```

The Django development server will normally be available at:

```text
http://127.0.0.1:8000/
```

---

## 6. Frontend Setup

Open another terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create the local frontend environment file from:

```text
frontend/.env.example
```

Configure the backend API URL.

Then start the frontend:

```bash
npm start
```

or, depending on the configured scripts:

```bash
npm run dev
```

---

# 🧪 Development Checks

### Django

```bash
python manage.py check
```

### Frontend

```bash
npm run build
```

These commands can be used to verify backend configuration and frontend compilation.

---

# 🔐 Environment & Security

The repository intentionally excludes local/private files such as:

```text
.env
db.sqlite3
venv/
node_modules/
build/
media/
staticfiles/
docs/
scratch/
```

The `.gitignore` file prevents these files from being committed.

Real:

- SMTP passwords
- API keys
- Secret keys
- Database files
- Local credentials

must remain outside the public repository.

---

# 🔄 Typical Business Workflow

A simplified company workflow looks like:

```text
Company
   │
   ├── Create Categories
   │
   ├── Register Products
   │       │
   │       └── Assign Suppliers
   │
   ├── Manage Warehouses
   │
   ├── Add Customers
   │
   ├── Create Purchase Orders
   │       │
   │       └── Receive Goods
   │
   ├── Inventory Updated
   │
   ├── Create Sales
   │       │
   │       └── Generate Invoice
   │
   ├── Treasury Updated
   │
   └── Reports / Analytics / Insights
```

---

# 🎯 Project Goals

InsightFlow was developed to combine several real-world business requirements into one SaaS platform:

- Multi-tenant architecture
- Inventory management
- Sales and purchasing workflows
- Warehouse management
- Business intelligence
- Analytics
- Machine learning
- Automated email communication
- Real-time notifications
- Subscription-based feature access
- Business reporting
- Company-level configuration
- Modern and scalable user interfaces

---

# 👨‍💻 Project Information

**Project:** InsightFlow

**Type:** Full-Stack SaaS Platform

**Domain:** Business Intelligence & Inventory Management

**Architecture:** Multi-Tenant SaaS

**Frontend:** React + Vite

**Backend:** Django + Django REST Framework

**Real-Time:** Django Channels + WebSockets

**Infrastructure:** Docker + Redis + SMTP

**Analytics/ML:** Pandas + NumPy + SciPy + Scikit-learn

---

# 📄 License

Copyright © 2026 Divy Javiya Prafulbhai.

This project is distributed under the license included in this repository.

See [`LICENSE`](LICENSE) for the complete terms.
