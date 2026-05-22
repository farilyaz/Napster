export default function Reviews() {
    return (
        <div className="w-full flex flex-col items-center justify-center gap-10 py-10">
            <h2 className="">What Developers Are Saying</h2>
            <div className="flex items-center gap-20">
                <div className="flex flex-col items-start gap-4 max-w-sm">
                    <p className="text-lg italic">&quot;Nap has revolutionized my workflow. It&apos;s like having a personal assistant for all my coding tasks!&quot;</p>
                    <span className="text-sm text-gray-400">- Jane Doe, Software Engineer at TechCorp</span>
                </div>
                <div className="flex flex-col items-start gap-4 max-w-sm">
                    <p className="text-lg italic">&quot;The AI CLI orchestration in Nap has saved me countless hours. I can&apos;t imagine going back to my old setup.&quot;</p>
                    <span className="text-sm text-gray-400">- John Smith, DevOps Engineer at CloudSolutions</span>
                </div>
                <div className="flex flex-col items-start gap-4 max-w-sm">
                    <p className="text-lg italic">&quot;Nap&apos;s security features give me peace of mind. It&apos;s the best tool I&apos;ve used for secure coding.&quot;</p>
                    <span className="text-sm text-gray-400">- Emily Johnson, Security Analyst at SecureTech</span>
                </div>
            </div>
        </div>
    );
}
