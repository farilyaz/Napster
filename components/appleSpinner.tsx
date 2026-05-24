const sticks = Array.from({ length: 12 }, (_, index) => index);

export default function AppleSpinner({ label = "Loading" }: { label?: string }) {
    return (
        <div className="flex flex-col items-center gap-4" role="status" aria-label={label}>
            <div className="relative h-9 w-9 animate-spin [animation-duration:900ms]">
                {sticks.map((stick) => (
                    <span
                        key={stick}
                        className="absolute left-1/2 top-1/2 h-2.5 w-1 rounded-full bg-white"
                        style={{
                            opacity: 0.18 + stick * 0.065,
                            transform: `rotate(${stick * 30}deg) translateY(-15px)`,
                            transformOrigin: "center 15px",
                        }}
                    />
                ))}
            </div>
            <span className="sr-only">{label}</span>
        </div>
    );
}
