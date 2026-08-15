export const PRICING_FEATURES = [
  {
    category: "Operations",
    features: [
      { name: "Inventory Management", core: true, suite: true },
      { name: "Products", core: true, suite: true },
      { name: "Categories", core: true, suite: true },
      { name: "Warehouses", core: true, suite: true },
      { name: "Purchases", core: true, suite: true },
      { name: "Sales", core: true, suite: true },
    ]
  },
  {
    category: "Finance & Admin",
    features: [
      { name: "Treasury", core: true, suite: true },
      { name: "Treasury Passbook", core: true, suite: true },
      { name: "Basic Reports", core: true, suite: true },
      { name: "Employee Management", core: true, suite: true },
      { name: "Role Based Access", core: true, suite: true },
    ]
  },
  {
    category: "Communication",
    features: [
      { name: "Notifications", core: true, suite: true },
      { name: "Real-Time Communication", core: true, suite: true },
      { name: "Support Ticket System", core: true, suite: true },
    ]
  },
  {
    category: "Business Intelligence",
    features: [
      { name: "Analytics", core: false, suite: true },
      { name: "Business Intelligence", core: false, suite: true },
      { name: "Forecasting", core: false, suite: true },
      { name: "AI Business Advisor", core: false, suite: true },
      { name: "Executive Reports", core: false, suite: true },
      { name: "Financial Insights", core: false, suite: true },
      { name: "Advanced Reports", core: false, suite: true },
      { name: "Future Premium Features", core: false, suite: true },
    ]
  }
];

export const CORE_FEATURES_LIST = PRICING_FEATURES.flatMap(c => c.features)
  .filter(f => f.core)
  .map(f => f.name);

export const SUITE_FEATURES_LIST = PRICING_FEATURES.flatMap(c => c.features)
  .filter(f => f.suite)
  .map(f => f.name);
