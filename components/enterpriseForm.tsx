"use client";

import { FormEvent, useState } from "react";

type SubmitState = "idle" | "sending" | "sent" | "error";

export default function EnterpriseForm() {
    const [submitState, setSubmitState] = useState<SubmitState>("idle");
    const [message, setMessage] = useState("");

    const submitForm = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSubmitState("sending");
        setMessage("");

        const form = event.currentTarget;
        const formData = new FormData(form);
        const payload = Object.fromEntries(formData.entries());

        try {
            const response = await fetch("/api/enterprise/contact", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const result = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(result.error || "Could not send the enterprise request.");
            }

            setSubmitState("sent");
            setMessage("Sent. We’ll get back to you soon.");
            form.reset();
        } catch (error) {
            setSubmitState("error");
            setMessage(error instanceof Error ? error.message : "Could not send the enterprise request.");
        }
    };

    return (
        <form onSubmit={submitForm} className="bg-transparent">
            <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                    <span className="text-sm text-[#b8b8b8]">Name</span>
                    <input name="name" type="text" required className="mt-2 w-full rounded-xl bg-[#181818] px-5 py-3 text-sm text-white outline-none ring-1 ring-white/10 transition placeholder:text-[#525252] focus:ring-white/25" placeholder="Your name" />
                </label>
                <label className="block">
                    <span className="text-sm text-[#b8b8b8]">Role</span>
                    <input name="role" type="text" required className="mt-2 w-full rounded-xl bg-[#181818] px-5 py-3 text-sm text-white outline-none ring-1 ring-white/10 transition placeholder:text-[#525252] focus:ring-white/25" placeholder="Founder, CTO, Engineering Lead" />
                </label>
            </div>

            <label className="mt-4 block">
                <span className="text-sm text-[#b8b8b8]">Company name</span>
                <input name="company" type="text" required className="mt-2 w-full rounded-xl bg-[#181818] px-5 py-3 text-sm text-white outline-none ring-1 ring-white/10 transition placeholder:text-[#525252] focus:ring-white/25" placeholder="Company or team name" />
            </label>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block">
                    <span className="text-sm text-[#b8b8b8]">Company email</span>
                    <input name="email" type="email" required className="mt-2 w-full rounded-xl bg-[#181818] px-5 py-3 text-sm text-white outline-none ring-1 ring-white/10 transition placeholder:text-[#525252] focus:ring-white/25" placeholder="you@company.com" />
                </label>
                <label className="block">
                    <span className="text-sm text-[#b8b8b8]">Employees</span>
                    <input name="employees" type="number" min="1" required className="mt-2 w-full rounded-xl bg-[#181818] px-5 py-3 text-sm text-white outline-none ring-1 ring-white/10 transition placeholder:text-[#525252] focus:ring-white/25" placeholder="50" />
                </label>
            </div>

            <label className="mt-4 block">
                <span className="text-sm text-[#b8b8b8]">Where would you like to use Nap?</span>
                <textarea name="use_case" required rows={7} className="mt-2 w-full resize-none rounded-xl bg-[#181818] px-5 py-4 text-sm leading-6 text-white outline-none ring-1 ring-white/10 transition placeholder:text-[#525252] focus:ring-white/25" placeholder="Tell us about your team, codebase, security needs, and rollout goals." />
            </label>

            {message ? (
                <p className={`mt-5 text-center text-sm ${submitState === "sent" ? "text-white" : "text-red-200"}`}>
                    {message}
                </p>
            ) : null}

            <div className="mt-6 flex justify-center">
                <button type="submit" disabled={submitState === "sending"} className="inline-flex w-full items-center justify-center rounded-full bg-white px-5 py-3 text-sm font-medium text-black transition hover:bg-[#d9d9d9] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:min-w-40">
                    {submitState === "sending" ? "Sending..." : submitState === "sent" ? "Sent" : "Send"}
                </button>
            </div>
        </form>
    );
}
