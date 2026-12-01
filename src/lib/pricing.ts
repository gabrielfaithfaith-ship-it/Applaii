/** Reference-only service descriptions. There is no checkout or subscription state. */

export const pricingPlans = [
  {
    name: "Free tools",
    price: "$0",
    period: "always",
    description: "The four core AI tools, available directly without an account.",
    features: [
      "CV analysis with copyable findings",
      "Follow-up questions grounded in your CV",
      "Job description comparison",
      "Cover letter and career guidance",
    ],
    cta: "Open the free tools",
    href: "/free",
    note: "No signup. Temporary session.",
    featured: true,
  },
  {
    name: "Bespoke support",
    price: "On request",
    period: "",
    description: "Direct work with the Applaii team on a specific career decision or project.",
    features: [
      "Scoped review of your materials",
      "Written recommendations",
      "Direct conversation with the team",
    ],
    cta: "Discuss your needs",
    href: "/contact?topic=Bespoke%20support",
    note: "Paid work is arranged by direct contact, not a subscription.",
    featured: false,
  },
] as const;
