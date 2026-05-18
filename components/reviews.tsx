export default function Reviews() {
    return (
        <div className="w-full flex flex-col items-center justify-center gap-10 py-10">
            <h2 className="">What Developers Are Saying</h2>
            <div className="flex items-center gap-20">
                <div className="flex flex-col items-start gap-4 max-w-sm">
                    <p className="text-lg italic">"Nap has revolutionized my workflow. It's like having a personal assistant for all my coding tasks!"</p>
                    <span className="text-sm text-gray-400">- Jane Doe, Software Engineer at TechCorp</span>
                </div>
                <div className="flex flex-col items-start gap-4 max-w-sm">
                    <p className="text-lg italic">"The AI CLI orchestration in Nap has saved me countless hours. I can't imagine going back to my old setup."</p>
                    <span className="text-sm text-gray-400">- John Smith, DevOps Engineer at CloudSolutions</span>
                </div>
                <div className="flex flex-col items-start gap-4 max-w-sm">
                    <p className="text-lg italic">"Nap's security features give me peace of mind. It's the best tool I've used for secure coding."</p>
                    <span className="text-sm text-gray-400">- Emily Johnson, Security Analyst at SecureTech</span>
                </div>
            </div>
        </div>
    );
}
