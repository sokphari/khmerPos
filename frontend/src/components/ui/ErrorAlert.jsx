export default function ErrorAlert({ message, onRetry }) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-5 shadow-sm">
      <p className="text-sm font-bold text-red-700">
        {message || "Something went wrong."}
      </p>

      {onRetry ? (
        <button
          onClick={onRetry}
          className="mt-4 rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700"
        >
          Retry
        </button>
      ) : null}
    </div>
  );
}