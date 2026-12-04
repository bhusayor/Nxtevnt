import Image from "next/image";

export function ConciergePartner() {
  return <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#e5d8b9] bg-[#fcf8ee] p-4 sm:p-5">
    <span className="grid h-16 w-28 shrink-0 place-items-center rounded-xl border border-[#e9e0cb] bg-white p-2">
      <Image src="/images/guest-services/concierge-plug.png" alt="The Concierge Plug logo" width={150} height={75} className="h-full w-full object-contain" />
    </span>
    <div className="min-w-44 flex-1"><h3 className="text-sm font-semibold">The Concierge Plug</h3>
      <p className="mt-1 text-sm text-text-secondary">Independent guest services for hotel blocks, airport transfers and travel logistics.</p></div>
    <a href="https://www.theconciergeplug.com/" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center rounded-lg border border-[#d8c69e] bg-white px-3 text-sm font-semibold text-[#62491e] hover:bg-[#faf2de]">Visit The Concierge Plug</a>
  </section>;
}
