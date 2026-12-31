import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Layers,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';

const PDF_PATH = '/Time_Savings_on_Travels_Project_Report.pdf';
const PDF_FILENAME = 'Time_Savings_on_Travels_Project_Report.pdf';

const REPORT_SECTIONS = [
  { page: '01', title: 'Cover & Executive Overview', desc: 'Hero artwork, academic metadata, key project metrics, and live links.' },
  { page: '02', title: '1. Objectives & Scope', desc: 'Core project objectives, functional & non-functional scope, and stakeholders.' },
  { page: '03', title: '2. Technology Stack & Architecture', desc: 'Frontend, Express 5 API, dual SQLite/Supabase engine, and 4-tier SVG diagram.' },
  { page: '04', title: '3. Features & Functionalities', desc: 'Trilingual transit schedules, vehicle rentals, 3D guides, and user workflows.' },
  { page: '05', title: '4. UI/UX Screenshots', desc: 'High-resolution captures of Login, Register, Bus Schedule, and Admin Dashboard.' },
  { page: '06', title: '5. Challenges & Resolutions', desc: 'Engineering challenges, root causes, fixes, and QA verification summary.' },
  { page: '07', title: '6. Conclusion & Future Enhancements', desc: 'Outcomes, phased development roadmap, references, and sign-off.' },
];

export default function ProjectReport() {
  const [copied, setCopied] = useState(false);

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${PDF_PATH}`
      : PDF_PATH;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/about"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-busNavy hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to About
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
          <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
          TICT3153 · Software Engineering
        </span>
      </div>

      <section className="overflow-hidden rounded-3xl border border-blue-200 bg-white shadow-md">
        <div className="relative h-52 sm:h-64 w-full overflow-hidden bg-busNavy">
          <img
            src="/images/report-cover-hero.jpg"
            alt="Mullaitivu coastal highway with intercity bus and heritage temple"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/70 to-slate-950/25" />
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8 text-white">
            <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-300">
              University of Vavuniya · Faculty of Technology · Dept. of ICT
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold leading-tight">
              Time Savings on Travels — Project Report
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-blue-100">
              Prepared by Makesvaran Dinojan (2022/ICTS/136) · December 31, 2026
            </p>
          </div>
        </div>

        <div className="p-5 sm:p-8 space-y-6">
          <div className="grid gap-3 sm:grid-cols-3">
            <a
              href={PDF_PATH}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-2xl bg-busNavy px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-900 active:scale-[0.99]"
            >
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              Open Full PDF
            </a>
            <a
              href={PDF_PATH}
              download={PDF_FILENAME}
              className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.99]"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              Download PDF (7 Pages)
            </a>
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-slate-50 px-5 py-3.5 text-sm font-bold text-slate-800 transition hover:bg-slate-100"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  Link Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Copy PDF Link
                </>
              )}
            </button>
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-blue-200/80 bg-blue-50/70 p-4 text-xs sm:text-sm text-slate-700">
            <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-busNavy" aria-hidden="true" />
            <p className="leading-relaxed">
              On mobile devices, tap <strong>Download PDF</strong> or <strong>Open Full PDF</strong> above to view every page smoothly in your phone&apos;s built-in PDF viewer (clickable links work directly inside the PDF).
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-center">
              <p className="text-lg font-extrabold text-busNavy">7 Pages</p>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">A4 Report</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-center">
              <p className="text-lg font-extrabold text-emerald-700">3 Scripts</p>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">EN / தமிழ் / සිං</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-center">
              <p className="text-lg font-extrabold text-touristPurple">25 Districts</p>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">Covered</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-center">
              <p className="text-lg font-extrabold text-vehicleMaroon">TICT3153</p>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">Course Code</p>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-blue-200 bg-white p-5 sm:p-8 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-busNavy" aria-hidden="true" />
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">Report Contents</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {REPORT_SECTIONS.map((item) => (
            <div
              key={item.page}
              className="flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-busNavy text-xs font-extrabold text-white">
                P{item.page}
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="hidden md:block overflow-hidden rounded-3xl border border-blue-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-3.5">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <FileText className="h-4 w-4 text-busNavy" aria-hidden="true" />
            Inline Preview
          </div>
          <a
            href={PDF_PATH}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-bold text-busNavy hover:underline"
          >
            Open in New Tab
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
        <object
          data={`${PDF_PATH}#view=FitH`}
          type="application/pdf"
          className="h-[760px] w-full bg-slate-100"
          aria-label="Time Savings on Travels Project Report PDF"
        >
          <div className="flex flex-col items-center justify-center gap-3 p-12 text-center">
            <ShieldCheck className="h-10 w-10 text-busNavy" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-700">
              Inline preview is unavailable in this browser. Use the button below to open the PDF directly.
            </p>
            <a
              href={PDF_PATH}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-busNavy px-5 py-2.5 text-sm font-bold text-white"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              Open Full PDF
            </a>
          </div>
        </object>
      </section>
    </div>
  );
}
