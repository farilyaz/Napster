"use client";

import { assetPath } from "@/lib/assets";
import Image from "next/image";
import { useState } from "react";

const installCommand = "npm i -g nap-cli";

type CopyInstallButtonProps = {
    className?: string;
};

export default function CopyInstallButton({ className = "" }: CopyInstallButtonProps) {
    const [copied, setCopied] = useState(false);

    const copyInstallCommand = async () => {
        try {
            await navigator.clipboard.writeText(installCommand);
        } catch {
            const textarea = document.createElement("textarea");
            textarea.value = installCommand;
            textarea.style.position = "fixed";
            textarea.style.left = "-9999px";
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand("copy");
            document.body.removeChild(textarea);
        }

        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
    };

    return (
        <button
            type="button"
            onClick={copyInstallCommand}
            aria-label={copied ? "Copied npm install command" : "Copy npm install command"}
            className={`font-mono px-7 py-2 text-sm bg-white text-black font-medium rounded-full mt-5 ${className}`}
        >
            {installCommand}
            {copied ? (
                <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    className="inline-block ml-5 h-[18px] w-[18px]"
                    fill="currentColor"
                >
                    <path d="M8.2 14.3 3.9 10l1.3-1.3 3 3 6.6-6.6L16.1 6z" />
                </svg>
            ) : (
                <Image src={assetPath("/icons/copy.png")} alt="" width={15} height={15} className="inline-block ml-5 rotate-270" />
            )}
        </button>
    );
}
