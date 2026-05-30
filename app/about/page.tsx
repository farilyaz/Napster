export default function About() {
    return (
        <div className="w-full flex flex-col items-center justify-center gap-10 px-5 py-24 sm:px-10 lg:px-20 lg:py-40 ">
            <h2 className="text-3xl font-medium mt-3 sm:text-4xl">About Nap</h2>
            <p className="text-lg text-[#B8B8B8] max-w-3xl text-center">
                Nap is a project by a small team of engineers and researchers who are passionate about making AI coding agents more useful, safe, and accessible. We started Nap to build the tools we wanted for ourselves as builders, and to share those tools with the world.
            </p>
            <p className="text-lg text-[#B8B8B8] max-w-3xl text-center">
                We believe that AI coding agents have the potential to transform software development, but only if they are designed with care and responsibility. We are committed to building Nap in a way that prioritizes safety, transparency, and user control, and to sharing our research and insights with the broader community.
            </p>
            <p className="text-lg text-[#B8B8B8] max-w-3xl text-center">
                If you're interested in learning more about Nap, contributing to the project, or just saying hi, we'd love to hear from you! You can reach us at <a href="mailto:info@nap.com" className="text-white hover:underline">info@nap.com</a>.
            </p>
        </div>
    );
}
