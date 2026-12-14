import Link from "next/link";
import { ArrowLeft, QrCode } from "lucide-react";
import { CampusPulseLogo } from "@/components/brand";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAFBFD] bg-stage-glow">
      <header className="border-b border-slate-200 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center px-4">
          <CampusPulseLogo />
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="card-stage w-full max-w-md rounded-3xl p-8 text-center">
          <p className="font-mono text-sm font-bold text-indigo-600">404</p>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-slate-900">
            Room or page not found
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            The room code may be incorrect, or the link you followed no longer exists.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/join"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <QrCode className="h-4 w-4" />
              Join with Code
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Home
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
