# InsightFlow

## AI-Powered Business Intelligence & Inventory Management SaaS Platform

InsightFlow is a multi-tenant SaaS platform designed to help businesses manage their inventory, sales, purchases, suppliers, customers, treasury, reports, and business intelligence from a centralized platform.

The system is designed around two subscription tiers:

- **InsightFlow Core** — Inventory-focused platform
- **InsightFlow Business Suite** — Complete business management suite with Inventory + Business Intelligence & Analytics

The platform also includes a dedicated **Platform Owner** system for managing companies, subscriptions, pricing, revenue, notifications, branding, and platform-level operations.

---

# Table of Contents

- [Project Overview](#project-overview)
- [Key Highlights](#key-highlights)
- [Subscription Architecture](#subscription-architecture)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Major Modules](#major-modules)
- [Platform Owner](#platform-owner)
- [Inventory Management](#inventory-management)
- [Sales Management](#sales-management)
- [Purchase Management](#purchase-management)
- [Customer & Supplier Management](#customer--supplier-management)
- [Treasury & Passbook](#treasury--passbook)
- [Reports](#reports)
- [Business Intelligence & Analytics](#business-intelligence--analytics)
- [Notifications](#notifications)
- [Automated Email System](#automated-email-system)
- [Docker](#docker)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Environment Configuration](#environment-configuration)
- [Backend Setup](#backend-setup)
- [Frontend Setup](#frontend-setup)
- [Running with Docker](#running-with-docker)
- [SMTP Configuration](#smtp-configuration)
- [Database](#database)
- [Subscription & Trial System](#subscription--trial-system)
- [Security & Multi-Tenancy](#security--multi-tenancy)
- [Development Notes](#development-notes)
- [Future Improvements](#future-improvements)
- [License](#license)

---

# Project Overview

InsightFlow is built as a multi-tenant business management SaaS platform.

The system separates the responsibilities of the platform owner and individual company accounts.

### Platform Owner

The Platform Owner manages the SaaS platform itself, including:

- Company management
- Company activation/suspension/blocking
- Subscription management
- Pricing configuration
- Revenue and payment information
- Platform branding
- Platform notifications
- Customer inquiries
- System-level monitoring

### Company Users

Each company operates inside its own isolated tenant environment.

Depending on the company's subscription and permissions, users can access:

- Dashboard
- Products
- Categories
- Warehouses
- Suppliers
- Customers
- Sales
- Purchase Orders
- Treasury
- Reports
- Business Intelligence
- Analytics
- Notifications
- Company settings

---

# Key Highlights

- Multi-tenant SaaS architecture
- Django REST Framework backend
- React frontend
- Role-based access control
- Subscription-based feature access
- Inventory management
- Product and category management
- Warehouse management
- Supplier management
- B2B customer management
- Sales management
- Purchase order management
- Treasury management
- Treasury Passbook PDF generation
- Business Intelligence and Analytics
- Reports
- Automated email system
- Real-time in-app notifications
- WebSocket communication
- Docker-based service communication
- Platform Owner dashboard
- Subscription trials
- Pricing management
- Company status management
- Audit and activity information
- Responsive frontend
- Glassmorphism-based selection interfaces
- Server-side searching and pagination
- PDF report generation
- Company-level data isolation

---

# Subscription Architecture

InsightFlow uses a simplified two-plan architecture.

## 1. InsightFlow Core

This is the current Inventory-only plan.

It provides access to the core business and inventory management functionality, including:

- Products
- Categories
- Suppliers
- Warehouses
- Customers
- Sales
- Purchase Orders
- Treasury
- Inventory reports
- Stock management
- Inventory alerts

---

## 2. InsightFlow Business Suite

This is the complete business management plan.

It includes everything in **InsightFlow Core**, plus:

- Business Intelligence
- Analytics
- Business dashboards
- Advanced business insights
- Analytics reports
- Data visualization
- Business analysis functionality

---

## Business Suite Trial

A trial is provided for the **InsightFlow Business Suite**.

The trial is not a third subscription tier in the normal paid-plan structure.

Instead:

```text
Business Suite Trial
        ↓
Trial access to
InsightFlow Business Suite
The Platform Owner can configure the trial duration.

System Architecture

High-level architecture:

                    ┌──────────────────────────┐
                    │       End Users          │
                    └────────────┬─────────────┘
                                 │
                                 ▼
                    ┌──────────────────────────┐
                    │     React Frontend       │
                    │      Vite / React        │
                    └────────────┬─────────────┘
                                 │
                  REST API       │       WebSocket
                                 │
                    ┌────────────▼─────────────┐
                    │      Django Backend      │
                    │   Django REST Framework  │
                    └────────────┬─────────────┘
                                 │
              ┌──────────────────┼──────────────────┐
              │                  │                  │
              ▼                  ▼                  ▼
       ┌────────────┐    ┌──────────────┐   ┌──────────────┐
       │ Database   │    │ Notifications│   │ Email / SMTP │
       │            │    │  WebSockets  │   │    System    │
       └────────────┘    └──────────────┘   └──────────────┘
              │
              ▼
       ┌────────────────────┐
       │ Business Modules   │
       │ Inventory / Sales  │
       │ Purchase / Treasury│
       │ Analytics / Reports│
       └────────────────────┘

Docker can be used to provide the required service environment and communication between application services.
Technology Stack
Frontend
React.js
Vite
JavaScript
Axios
React Router
Bootstrap
CSS
Responsive UI
Custom UI components
Glassmorphism components
Backend
Python
Django
Django REST Framework
Django Channels
WebSockets
ReportLab
Pandas
NumPy
Scikit-learn
SciPy
Database

The project uses SQLite for local development.

The architecture can be configured for a production database such as PostgreSQL.

Infrastructure
Docker
Docker Compose
SMTP
WebSockets
Major Modules

InsightFlow is divided into several major modules.

Platform Management
        │
        ├── Company Management
        ├── Subscription Management
        ├── Pricing Management
        ├── Revenue / Payments
        ├── Branding
        └── Platform Notifications


Company Management
        │
        ├── Inventory
        ├── Sales
        ├── Purchases
        ├── Customers
        ├── Suppliers
        ├── Warehouses
        ├── Treasury
        ├── Reports
        └── Business Suite
              ├── Analytics
              └── Business Intelligence
Platform Owner

The Platform Owner has a dedicated management dashboard.

Main capabilities include:

Company Management
Create companies
Activate companies
Suspend companies
Block companies
Restore company access
Manage company status reasons
View company information

When blocking or suspending a company, the Platform Owner can provide a reason.

The company can then see:

Account status
Reason
Who performed the action
Date/time
Recommended next action
Pricing Management

InsightFlow uses a fixed subscription architecture.

The Platform Owner cannot create arbitrary subscription plans.

The official plans are:

InsightFlow Core
InsightFlow Business Suite
Business Suite Trial

The Platform Owner can configure supported pricing information such as:

Monthly price
Yearly price
Plan status
Description
Features
Trial duration
Inventory Management

Inventory management is one of the core modules of InsightFlow.

It includes:

Products
Product creation
Product categories
Product pricing
Supplier association
Stock information
Product selection
Product filtering
Categories

Products can be organized into categories.

The product selection workflow respects category filtering so that selecting a category only displays products belonging to that category.

Warehouses

Businesses can manage:

Multiple warehouses
Warehouse stock
Stock movements
Product availability
Inventory Alerts

The system can provide alerts related to inventory conditions.

Sales Management

The Sales module allows companies to create and manage sales transactions.

Features include:

Customer selection
Product selection
Category-based product filtering
Quantity management
Pricing
Sale creation
Invoice generation
Customer information
Treasury integration
Scalable Customer Selection

Instead of loading a huge customer list into a traditional dropdown, InsightFlow uses a searchable selection dialog.

The dialog provides:

Server-side search
Pagination
Debounced search
Customer information
Glassmorphism UI
Responsive design

This approach remains usable even when a company has a large number of customers.

Purchase Management

The Purchase module manages purchase orders and incoming inventory.

Features include:

Supplier selection
Product selection
Purchase order creation
Supplier-specific product filtering
Category filtering
Receiving goods
Warehouse selection
Inventory updates

The supplier selection interface uses the same scalable searchable dialog system used for customers.

Customer & Supplier Management
Customers

InsightFlow supports B2B customer management.

Customer information includes:

Business Name
Contact Person / Business Owner
Email
Phone
Address
GST Number

GST validation is company-specific.

The same GST number may exist in two different companies, but duplicate GST numbers are not allowed within the same company account.

Customer deletion also considers existing sales relationships to preserve historical business data.

Suppliers

Supplier information includes supplier identification and business information.

Products can be associated with suppliers.

This association is used when creating purchase orders so that selecting a supplier only exposes products belonging to that supplier.

Treasury & Passbook

The Treasury module manages business financial transactions.

Users can view transaction information directly from the treasury dashboard.

InsightFlow also provides a Treasury Passbook feature.

Users can generate professional PDF statements for:

Today
Yesterday
This Week
Last Week
This Month
Last Month
Current Financial Year
All Transactions
Custom Date Range

Optional filters include:

Transaction category
Transaction type
Date range
Passbook PDF

The generated PDF includes:

Company name
Company address
GST information when available
Statement period
Generated date
Generated by
Opening balance
Total income
Total expenses
Net cash flow
Closing balance
Transaction table
Running balance
Transaction creator

The transaction table can span multiple pages with repeating headers.

The PDF is generated using the existing ReportLab-based report engine.

Reports

InsightFlow provides reporting functionality based on the company's subscription.

Core Reports

Inventory-related reports are available to InsightFlow Core users.

Examples include:

Inventory reports
Stock-related reports
Sales-related reports
Purchase-related reports
Treasury-related reports
Business Suite Reports

Business Suite users additionally receive analytics and business intelligence reports.

Report access is controlled by subscription and feature permissions.

Business Intelligence & Analytics

Business Intelligence and Analytics are part of the InsightFlow Business Suite.

The standalone Analytics-only subscription has been removed.

The Business Suite can provide:

Business KPIs
Analytics dashboards
Charts
Data visualization
Business insights
Sales analysis
Revenue analysis
Inventory analysis
Trend analysis
Forecasting
Anomaly detection
Business health information

The analytics functionality is protected through subscription-based feature access.

Automated Email System

InsightFlow includes an automated email system using SMTP.

The email system is used for platform and company workflows such as:

Welcome emails
Account activation
Account deactivation
Account suspension
Account blocking
Subscription-related notifications
Other system-generated emails

The backend contains dedicated email services and templates.

SMTP Configuration

The SMTP configuration is provided through environment variables.

Never commit your real .env file to GitHub.

The repository contains .env.example files containing placeholders.

A typical backend SMTP configuration looks like:

EMAIL_HOST=smtp.example.com
EMAIL_PORT=587
EMAIL_HOST_USER=your-email@example.com
EMAIL_HOST_PASSWORD=your-smtp-password
EMAIL_USE_TLS=True
EMAIL_USE_SSL=False
DEFAULT_FROM_EMAIL=your-email@example.com

Use the SMTP settings provided by your email provider.

For example:

SMTP Server
     │
     │ SMTP
     ▼
Django Email Service
     │
     ├── Welcome Email
     ├── Account Status Email
     ├── Subscription Email
     └── Other Notifications
Important

Never put real SMTP credentials directly inside Python or React source code.

Use .env instead.

Real-Time Notifications

InsightFlow includes a real-time notification system using WebSockets.

The backend uses Django Channels to maintain WebSocket connections.

The system can deliver notifications without requiring the user to manually refresh the page.

Examples include:

Company notifications
Account status updates
Subscription-related notifications
Platform Owner notifications
Contact/inquiry notifications

Notification routing is tenant-aware so that company notifications remain isolated between companies.

Platform Owner notifications are handled separately from company notifications.

Docker

Docker is used to provide a consistent development/runtime environment.

Docker Compose can be used to run the required services together.

Typical architecture:

┌─────────────────────┐
│      Frontend       │
│      React/Vite     │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│       Backend       │
│ Django + DRF        │
│ Django Channels     │
└──────────┬──────────┘
           │
     ┌─────┴─────┐
     ▼           ▼
 Database     Supporting
             Services

Docker helps avoid environment differences between development machines.

Running with Docker

Make sure Docker Desktop is installed and running.

From the project root:

docker-compose up --build

Or, depending on the Docker Compose version:

docker compose up --build

To run the services in the background:

docker-compose up -d --build

To stop the services:

docker-compose down

To rebuild after code changes:

docker-compose up --build
Project Structure
InsightFlow/
│
├── backend/
│   ├── accounts/
│   │   └── Authentication, companies, subscriptions, treasury
│   │
│   ├── analytics/
│   │   └── Business Intelligence and Analytics
│   │
│   ├── branding/
│   │   └── Branding configuration
│   │
│   ├── common/
│   │   └── Shared backend functionality
│   │
│   ├── config/
│   │   └── Django configuration
│   │
│   ├── emails/
│   │   └── SMTP services and email templates
│   │
│   ├── inventory/
│   │   └── Products, categories, suppliers, warehouses
│   │
│   ├── notifications/
│   │   └── Notification and WebSocket functionality
│   │
│   ├── reports/
│   │   └── Report and PDF generation
│   │
│   ├── sales/
│   │   └── Customers, sales and invoices
│   │
│   ├── support/
│   │   └── Support/contact functionality
│   │
│   ├── website/
│   │   └── Public website functionality
│   │
│   ├── manage.py
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── ...
│   ├── package.json
│   ├── package-lock.json
│   ├── Dockerfile
│   └── .env.example
│
├── docker-compose.yml
├── migrate_subscriptions.py
├── .gitignore
├── LICENSE
└── README.md
Prerequisites

Before running InsightFlow manually, install:

Required
Python 3.x
Node.js
npm
Git
Recommended
Docker Desktop
Docker Compose
Environment Configuration

The project uses environment variables for configuration and secrets.

Never commit real environment files.

Create the backend environment file:

cd backend

Then create:

.env

using:

.env.example

as a reference.

For the frontend, create the required environment file using:

frontend/.env.example

as a reference.

Backend Setup

Navigate to the backend:

cd backend

Create a virtual environment:

Windows
python -m venv venv
venv\Scripts\activate
Linux / macOS
python3 -m venv venv
source venv/bin/activate

Install dependencies:

pip install -r requirements.txt

Create your environment file:

.env

Run migrations:

python manage.py migrate

Check the Django project:

python manage.py check

Start the backend:

python manage.py runserver

The backend will normally be available at:

http://127.0.0.1:8000/
Frontend Setup

Open another terminal.

Navigate to:

cd frontend

Install dependencies:

npm install

Start the development server:

npm start

If the project is configured for Vite directly, the equivalent command may be:

npm run dev

The frontend URL depends on the configured development server.

Database

SQLite is used for local development.

The local database file:

db.sqlite3

is intentionally excluded from Git.

This means a fresh clone of the repository must create its own database using Django migrations:

python manage.py migrate

For a production deployment, the application can be configured to use PostgreSQL or another supported database configuration.

Subscription & Trial System

InsightFlow uses subscription-based feature access.

The current architecture contains:

InsightFlow Core
        │
        └── Inventory functionality


InsightFlow Business Suite
        │
        ├── Inventory
        └── Business Intelligence & Analytics


Business Suite Trial
        │
        └── Temporary Business Suite access

Feature access is controlled by the authenticated company's subscription.

The system also supports company subscription states such as:

Trial
Active
Suspended
Expired
Blocked

Company account status and subscription status are handled separately.

Security & Multi-Tenancy

InsightFlow is designed as a multi-tenant SaaS application.

Each company operates within its own tenant context.

Company users should only access data belonging to their company.

Tenant isolation is applied across business modules such as:

Products
Suppliers
Customers
Sales
Purchases
Treasury
Reports
Notifications

Platform Owner functionality is separated from company-level functionality.

Account Status Handling

Company accounts can have different platform statuses.

Active

Normal access according to the company's subscription.

Suspended

The company can authenticate and view its suspension information, but normal company functionality is restricted.

Blocked

The company can authenticate and view its blocking information, but normal company functionality is restricted.

Status information can include:

Status
Reason
Date
Action performed by
Instructions for the company
Development Notes

The following files and directories are intentionally excluded from the repository:

.env
db.sqlite3
venv/
node_modules/
build/
media/
docs/
scratch/
logs/

These contain local configuration, generated files, development artifacts, or sensitive information.

Important Security Notes

Never commit:

SMTP passwords
API keys
Django secret keys
Database credentials
.env files
Private certificates
Personal access tokens

Use environment variables instead.

Before publishing changes, always verify:

git status

and ensure no sensitive files are staged.

Future Improvements

Potential future improvements include:

Further refinement of AI-powered business analysis
Additional business intelligence capabilities
More advanced forecasting
Additional analytics visualizations
Additional integrations
Production deployment optimization
Additional automated testing
Performance optimization
Project Status

InsightFlow currently contains a working end-to-end SaaS architecture with:

Platform Owner dashboard
Company dashboards
Inventory management
Sales
Purchases
Customers
Suppliers
Warehouses
Treasury
Treasury Passbook
Reports
Subscription management
Pricing management
Business Suite
Analytics
Automated email workflows
Real-time notifications
Docker support
Multi-tenant access control

The project is actively maintained for further polishing and improvements.

Author
Divy Javiya

Developer and creator of InsightFlow.

InsightFlow was developed as a major academic software project and is also maintained as a personal portfolio project.

License

Copyright (c) 2026 Divy Javiya.

All Rights Reserved.

See the LICENSE file for the complete terms governing the use of this source code.



### 🔥 A few important changes I made from your old README


I deliberately removed the old:


```text
docs/README.md