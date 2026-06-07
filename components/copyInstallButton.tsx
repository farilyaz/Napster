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
            className={`inline-flex w-max items-center justify-center rounded-full bg-white px-7 py-2 text-sm font-medium text-black transition hover:bg-gray-200 ${className}`}
        >
            Get started
        </Link>
    );
}
