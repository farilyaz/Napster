import Link from "next/link";
import { authLoginUrl } from "@/lib/auth-domain";
import { demoAuthBypassEnabled } from "@/lib/demo-auth";

type CopyInstallButtonProps = {
    className?: string;
};

export default function CopyInstallButton({ className = "" }: CopyInstallButtonProps) {
    return (
        <Link
            href={demoAuthBypassEnabled ? "/dashboard" : authLoginUrl()}
            className={`inline-flex w-max items-center justify-center rounded-full bg-white px-9 py-3 text-base font-medium leading-none text-black transition hover:bg-gray-200 ${className}`}
        >
            <span className="leading-none">Download For MacOS</span>
            <svg viewBox="0 0 24 24" className="ml-2 h-5 w-5 shrink-0 translate-y-[-0.5px]" fill="currentColor" aria-hidden="true">
                <path d="M16.36 12.37c-.02-2.06 1.69-3.05 1.77-3.1-1-.1-2.37-.96-3.31-.96-1.4 0-2.65.82-3.35.82-.72 0-1.82-.78-2.99-.76-1.54.02-2.96.9-3.75 2.28-1.6 2.78-.41 6.9 1.15 9.15.76 1.1 1.67 2.34 2.86 2.29 1.15-.05 1.58-.74 2.97-.74 1.38 0 1.78.74 2.99.72 1.24-.02 2.02-1.12 2.78-2.22.87-1.28 1.23-2.52 1.25-2.58-.03-.01-2.39-.91-2.37-3.9ZM13.9 6.83c.64-.77 1.07-1.85.95-2.92-.92.04-2.04.61-2.7 1.38-.59.68-1.11 1.78-.97 2.82 1.03.08 2.08-.52 2.72-1.28Z" />
            </svg>
        </Link>
    );
}
