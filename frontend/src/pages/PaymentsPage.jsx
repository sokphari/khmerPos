const payments = [
  { ref: "PAY-1001", method: "Cash", amount: "$8.50", status: "Paid" },
  { ref: "PAY-1002", method: "Bakong QR", amount: "$12.00", status: "Pending" },
  { ref: "PAY-1003", method: "Card", amount: "$5.25", status: "Paid" },
];

export default function PaymentsPage() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 p-5">
        <h3 className="text-lg font-bold text-slate-950">Payment Transactions</h3>
        <p className="text-sm text-slate-500">
          Track cash, card, wallet, and Bakong QR payment records.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-5 py-4">Reference</th>
              <th className="px-5 py-4">Method</th>
              <th className="px-5 py-4">Amount</th>
              <th className="px-5 py-4">Status</th>
              <th className="px-5 py-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {payments.map((payment) => (
              <tr key={payment.ref}>
                <td className="px-5 py-4 font-semibold text-slate-950">
                  {payment.ref}
                </td>
                <td className="px-5 py-4 text-slate-500">{payment.method}</td>
                <td className="px-5 py-4 font-bold text-slate-950">
                  {payment.amount}
                </td>
                <td className="px-5 py-4">
                  <span
                    className={[
                      "rounded-full px-3 py-1 text-xs font-bold",
                      payment.status === "Paid"
                        ? "bg-green-50 text-green-700"
                        : "bg-amber-50 text-amber-700",
                    ].join(" ")}
                  >
                    {payment.status}
                  </span>
                </td>
                <td className="px-5 py-4 text-right">
                  <button className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
