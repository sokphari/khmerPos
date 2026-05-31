import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../lib/api";
import LoadingCard from "../components/ui/LoadingCard";
import ErrorAlert from "../components/ui/ErrorAlert";
import EmptyState from "../components/ui/EmptyState";

const groupLabels = {
  general: "General",
  pos: "POS",
  payment: "Payment",
  delivery: "Delivery",
  receipt: "Receipt",
  inventory: "Inventory",
};

const groupDescriptions = {
  general: "Application name, currency, support, and business defaults.",
  pos: "Default POS order behavior, tax, and table settings.",
  payment: "Payment methods and payment defaults.",
  delivery: "Delivery fee, radius, auto assignment, and delivery timing.",
  receipt: "Receipt title, footer, and printed information.",
  inventory: "Low stock threshold and stock control rules.",
};

function normalizeFormValue(setting) {
  if (setting.type === "boolean") {
    return Boolean(setting.value);
  }

  if (setting.value === null || setting.value === undefined) {
    return "";
  }

  return String(setting.value);
}

export default function SettingsPage() {
  const [settings, setSettings] = useState({});
  const [activeGroup, setActiveGroup] = useState("general");
  const [formValues, setFormValues] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function loadSettings() {
    setIsLoading(true);
    setError("");
    setSuccessMessage("");

    try {
      const response = await apiRequest("/admin/settings");
      const loadedSettings = response.data.settings || {};

      setSettings(loadedSettings);

      const firstGroup = Object.keys(loadedSettings)[0] || "general";
      setActiveGroup((current) => loadedSettings[current] ? current : firstGroup);

      const preparedValues = {};

      Object.entries(loadedSettings).forEach(([group, items]) => {
        preparedValues[group] = {};

        items.forEach((setting) => {
          preparedValues[group][setting.key] = normalizeFormValue(setting);
        });
      });

      setFormValues(preparedValues);
    } catch (exception) {
      setError(exception.message || "Failed to load settings.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);

  const groups = useMemo(() => Object.keys(settings), [settings]);

  const activeSettings = settings[activeGroup] || [];

  function handleChange(setting, value) {
    setFormValues((current) => ({
      ...current,
      [activeGroup]: {
        ...(current[activeGroup] || {}),
        [setting.key]: value,
      },
    }));
  }

  async function handleSave() {
    setIsSaving(true);
    setError("");
    setSuccessMessage("");

    try {
      await apiRequest(`/admin/settings/${activeGroup}`, {
        method: "PUT",
        body: JSON.stringify({
          settings: formValues[activeGroup] || {},
        }),
      });

      setSuccessMessage(`${groupLabels[activeGroup] || activeGroup} settings saved successfully.`);
      await loadSettings();
    } catch (exception) {
      setError(exception.message || "Failed to save settings.");
    } finally {
      setIsSaving(false);
    }
  }

  function renderInput(setting) {
    const value = formValues?.[activeGroup]?.[setting.key];

    if (setting.type === "boolean") {
      return (
        <button
          type="button"
          onClick={() => handleChange(setting, !value)}
          className={[
            "rounded-xl px-5 py-3 text-sm font-bold transition",
            value
              ? "bg-green-50 text-green-700"
              : "bg-slate-100 text-slate-600",
          ].join(" ")}
        >
          {value ? "Enabled" : "Disabled"}
        </button>
      );
    }

    if (setting.type === "select") {
      return (
        <select
          value={value || ""}
          onChange={(event) => handleChange(setting, event.target.value)}
          className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
        >
          {(setting.options || []).map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      );
    }

    if (setting.type === "number" || setting.type === "integer") {
      return (
        <input
          type="number"
          step={setting.type === "integer" ? "1" : "0.01"}
          value={value || ""}
          onChange={(event) => handleChange(setting, event.target.value)}
          className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
        />
      );
    }

    return (
      <input
        value={value || ""}
        onChange={(event) => handleChange(setting, event.target.value)}
        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
      />
    );
  }

  if (isLoading) {
    return <LoadingCard message="Loading settings..." />;
  }

  return (
    <div className="space-y-6">
      {error ? <ErrorAlert message={error} onRetry={loadSettings} /> : null}

      {successMessage ? (
        <div className="rounded-2xl border border-green-200 bg-green-50 p-4 text-sm font-bold text-green-700">
          {successMessage}
        </div>
      ) : null}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-950">
              System Settings
            </h3>
            <p className="text-sm text-slate-500">
              Configure global behavior for POS, payment, delivery, receipts, and inventory.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={loadSettings}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              Refresh
            </button>

            <button
              onClick={handleSave}
              disabled={isSaving}
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:bg-blue-300"
            >
              {isSaving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </div>
      </div>

      {groups.length === 0 ? (
        <EmptyState
          title="No settings found"
          description="Run the settings seeder or refresh the page."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <aside className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            {groups.map((group) => (
              <button
                key={group}
                onClick={() => {
                  setActiveGroup(group);
                  setSuccessMessage("");
                }}
                className={[
                  "mb-1 w-full rounded-xl px-4 py-3 text-left text-sm font-bold transition",
                  activeGroup === group
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-950",
                ].join(" ")}
              >
                {groupLabels[group] || group}
              </button>
            ))}
          </aside>

          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 p-5">
              <h3 className="text-lg font-bold text-slate-950">
                {groupLabels[activeGroup] || activeGroup} Settings
              </h3>
              <p className="text-sm text-slate-500">
                {groupDescriptions[activeGroup] || "Manage this setting group."}
              </p>
            </div>

            <div className="grid gap-5 p-5 md:grid-cols-2">
              {activeSettings.map((setting) => (
                <div
                  key={setting.key}
                  className="rounded-2xl border border-slate-200 p-5"
                >
                  <div className="mb-3">
                    <label className="text-sm font-black text-slate-950">
                      {setting.label}
                    </label>
                    <p className="mt-1 text-xs font-semibold text-slate-400">
                      {activeGroup}.{setting.key}
                    </p>
                  </div>

                  {renderInput(setting)}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}