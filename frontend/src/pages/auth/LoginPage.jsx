import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Lock, Mail, Store } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({
    email: "admin@khmerpos.com",
    password: "password",
  });

  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const redirectTo = location.state?.from?.pathname || "/";

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  function handleChange(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await login(form);
      navigate(redirectTo, { replace: true });
    } catch (exception) {
      setError(exception.message || "Unable to login.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 lg:grid lg:grid-cols-[1fr_520px]">
      <section className="hidden min-h-screen flex-col justify-between bg-gradient-to-br from-blue-700 via-indigo-800 to-slate-950 p-10 text-white lg:flex">
        <div>
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
            <Store size={28} />
          </div>

          <h1 className="mt-8 max-w-2xl text-5xl font-black leading-tight">
            KhmerPOS Commerce Operating System
          </h1>

          <p className="mt-5 max-w-xl text-base leading-7 text-blue-100">
            Manage restaurant POS, inventory, delivery, payment, vendors,
            customers, and marketplace operations from one production-ready admin.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="rounded-2xl bg-white/10 p-5 backdrop-blur">
            <p className="text-2xl font-black">POS</p>
            <p className="mt-2 text-sm text-blue-100">Fast restaurant orders</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-5 backdrop-blur">
            <p className="text-2xl font-black">Stock</p>
            <p className="mt-2 text-sm text-blue-100">Inventory control</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-5 backdrop-blur">
            <p className="text-2xl font-black">Market</p>
            <p className="mt-2 text-sm text-blue-100">Multi-vendor ready</p>
          </div>
        </div>
      </section>

      <section className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-lg font-black text-white">
              KP
            </div>
            <h1 className="mt-4 text-2xl font-black text-slate-950">KhmerPOS</h1>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
            <div>
              <h2 className="text-2xl font-black text-slate-950">
                Login to Admin
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Use your KhmerPOS admin account.
              </p>
            </div>

            {error ? (
              <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
                {error}
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label className="text-sm font-bold text-slate-700">
                  Email address
                </label>
                <div className="mt-2 flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-50">
                  <Mail size={18} className="text-slate-400" />
                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    className="w-full border-0 bg-transparent text-sm font-semibold text-slate-900 outline-none"
                    placeholder="admin@khmerpos.com"
                    disabled={isSubmitting}
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">
                  Password
                </label>
                <div className="mt-2 flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-50">
                  <Lock size={18} className="text-slate-400" />
                  <input
                    name="password"
                    type="password"
                    value={form.password}
                    onChange={handleChange}
                    className="w-full border-0 bg-transparent text-sm font-semibold text-slate-900 outline-none"
                    placeholder="password"
                    disabled={isSubmitting}
                  />
                </div>
              </div>

              <button
                disabled={isSubmitting}
                className="w-full rounded-xl bg-blue-600 px-5 py-3 text-sm font-black text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
              >
                {isSubmitting ? "Logging in..." : "Login"}
              </button>
            </form>

            <div className="mt-6 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
              <p>
                <span className="font-bold">Demo Email:</span>{" "}
                admin@khmerpos.com
              </p>
              <p className="mt-1">
                <span className="font-bold">Demo Password:</span> password
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
