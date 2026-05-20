const settings = [
  {
    title: "Business Settings",
    description: "Business profile, branches, taxes, service charges, and invoice settings.",
  },
  {
    title: "POS Settings",
    description: "Tables, KOT printer, invoice printer, order types, and cashier rules.",
  },
  {
    title: "Marketplace Settings",
    description: "Vendor approval, commission rules, payout methods, and store categories.",
  },
  {
    title: "Delivery Settings",
    description: "Delivery zones, rider assignment, delivery fees, and city operations.",
  },
  {
    title: "Payment Settings",
    description: "Cash, card, Bakong QR, wallet, and transaction verification settings.",
  },
  {
    title: "User & Role Settings",
    description: "Admin users, vendor users, cashier permissions, and access control.",
  },
];

export default function SettingsPage() {
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {settings.map((item) => (
        <div
          key={item.title}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h3 className="text-lg font-bold text-slate-950">{item.title}</h3>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {item.description}
          </p>
          <button className="mt-5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">
            Configure
          </button>
        </div>
      ))}
    </div>
  );
}
