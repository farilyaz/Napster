export default function AppleSpinner({ label = "Loading" }: { label?: string }) {
    return (
        <div className="flex flex-col items-center gap-4" role="status" aria-label={label}>
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white" />
            <span className="sr-only">{label}</span>
        </div>
    );
}
