"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Download,
  FileText,
  Globe,
  Printer,
  ShieldCheck,
  User,
} from "lucide-react";
import ThemeToggle from "../../app/components/ThemeToggle";

const COMMERCIAL_HIGHLIGHTS = [
  { label: "Advance Payment", value: "30% Mandatory" },
  { label: "Delivery Timeline", value: "30 Calendar Days" },
  { label: "Maintenance & Support", value: "12 Months" },
  { label: "Concurrent Capacity", value: "150 Active Users" },
];

export default function UdhayaAgreement() {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#f7f7f5] text-[#171717] transition-colors dark:bg-[#0c0d0f] dark:text-[#f5f5f5] print:bg-white print:text-black">
      {/* Top Action Bar (hidden when printing) */}
      <header className="sticky top-0 z-20 border-b border-black/[0.08] bg-white/85 backdrop-blur-md dark:border-white/[0.1] dark:bg-[#141518]/85 print:hidden">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-black/[0.08] bg-white px-3 py-2 text-xs font-medium text-[#171717] transition hover:bg-black/[0.04] dark:border-white/[0.1] dark:bg-[#1c1e22] dark:text-white dark:hover:bg-white/[0.08]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Home</span>
            </Link>
            <div className="hidden sm:block">
              <p className="text-xs font-semibold tracking-wide text-[#0f766e] dark:text-[#5eead4]">
                ADIZ CODEZ
              </p>
              <p className="text-xs text-[#62666f] dark:text-[#a3a7b0]">
                Ref: AC/2026/UDH/001
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-xl border border-black/[0.08] bg-white px-3.5 py-2 text-xs font-semibold text-[#171717] transition hover:bg-black/[0.04] dark:border-white/[0.1] dark:bg-[#1c1e22] dark:text-white dark:hover:bg-white/[0.08]"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Agreement</span>
            </button>

            <a
              href="/agreements/ADIZ_CODEZ_Agreement_AC_2026_UDH_001.pdf"
              download="ADIZ_CODEZ_Agreement_AC_2026_UDH_001.pdf"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f766e] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0d655e] dark:bg-[#5eead4] dark:text-[#0c0d0f] dark:hover:bg-[#4fd9c2]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download PDF</span>
            </a>

            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Document Container */}
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10 print:max-w-none print:px-0 print:py-0">
        <article className="agreement-sheet rounded-3xl border border-black/[0.08] bg-white p-6 shadow-sm dark:border-white/[0.1] dark:bg-[#141518] sm:p-10 md:p-12 print:rounded-none print:border-0 print:bg-white print:p-0 print:shadow-none">
          {/* Document Header */}
          <div className="border-b-2 border-[#171717] pb-6 dark:border-white/25 print:border-black">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-[#0f766e]/25 bg-[#0f766e]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#0f766e] dark:border-[#5eead4]/25 dark:bg-[#5eead4]/10 dark:text-[#5eead4] print:border-black/20 print:bg-transparent print:text-black">
                  <FileText className="h-3 w-3" />
                  <span>Official Service Agreement</span>
                </div>
                <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
                  ADIZ CODEZ
                </h1>
                <p className="mt-1 text-sm font-semibold uppercase tracking-wider text-[#62666f] dark:text-[#a3a7b0] print:text-neutral-700">
                  Software Development &amp; Maintenance Agreement
                </p>
              </div>

              <div className="space-y-1 text-sm sm:text-right">
                <p className="font-medium">
                  <span className="text-[#62666f] dark:text-[#a3a7b0] print:text-neutral-600">
                    Agreement Reference:{" "}
                  </span>
                  <span className="font-semibold">AC/2026/UDH/001</span>
                </p>
                <p className="inline-flex items-center gap-1.5 font-medium sm:justify-end">
                  <Calendar className="h-3.5 w-3.5 text-[#0f766e] dark:text-[#5eead4] print:hidden" />
                  <span className="text-[#62666f] dark:text-[#a3a7b0] print:text-neutral-600">
                    Date:{" "}
                  </span>
                  <span className="font-semibold">25 December 2026</span>
                </p>
              </div>
            </div>
          </div>

          {/* Parties */}
          <section className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 print:grid-cols-2">
            <div className="rounded-2xl border border-black/[0.08] bg-[#f7f7f5] p-5 dark:border-white/[0.1] dark:bg-[#1c1e22] print:rounded-lg print:border-neutral-300 print:bg-neutral-50">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#62666f] dark:text-[#a3a7b0] print:text-neutral-600">
                <Building2 className="h-3.5 w-3.5" />
                <span>Service Provider</span>
              </div>
              <p className="mt-2 text-base font-bold">ADIZ CODEZ</p>
              <p className="mt-1 text-sm text-[#62666f] dark:text-[#a3a7b0] print:text-neutral-700">
                Software Development Studio
              </p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-[#0f766e] dark:text-[#5eead4] print:text-black">
                <Globe className="h-3.5 w-3.5 print:hidden" />
                <span>https://www.adizcodez.com</span>
              </p>
            </div>

            <div className="rounded-2xl border border-black/[0.08] bg-[#f7f7f5] p-5 dark:border-white/[0.1] dark:bg-[#1c1e22] print:rounded-lg print:border-neutral-300 print:bg-neutral-50">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#62666f] dark:text-[#a3a7b0] print:text-neutral-600">
                <User className="h-3.5 w-3.5" />
                <span>Customer</span>
              </div>
              <p className="mt-2 text-base font-bold">
                Mr. Udhayakumar R (S/O Ramalingam)
              </p>
              <p className="mt-1 text-sm leading-relaxed text-[#62666f] dark:text-[#a3a7b0] print:text-neutral-700">
                15/5, Ponnappan Street, Vizhamangalam, Panruti, Cuddalore, Tamil
                Nadu - 607106
              </p>
            </div>
          </section>

          <p className="mt-4 text-xs italic text-[#62666f] dark:text-[#a3a7b0] print:text-neutral-600">
            Hereinafter referred to individually as a &ldquo;Party&rdquo; and
            collectively as the &ldquo;Parties&rdquo; (with Mr. Udhayakumar R
            referred to as the &ldquo;Customer&rdquo;).
          </p>

          {/* Commercial Highlights */}
          <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 print:grid-cols-4">
            {COMMERCIAL_HIGHLIGHTS.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-black/[0.08] bg-white px-3.5 py-3 dark:border-white/[0.1] dark:bg-[#1c1e22]/60 print:rounded-md print:border-neutral-300 print:bg-white"
              >
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#62666f] dark:text-[#a3a7b0] print:text-neutral-600">
                  {item.label}
                </p>
                <p className="mt-1 text-sm font-bold text-[#0f766e] dark:text-[#5eead4] print:text-black">
                  {item.value}
                </p>
              </div>
            ))}
          </section>

          {/* Agreement Clauses */}
          <div className="mt-8 space-y-7 text-sm leading-relaxed text-[#171717]/90 dark:text-[#f5f5f5]/90 print:space-y-5 print:text-[10pt] print:leading-snug print:text-black">
            {/* Section 1 */}
            <section className="space-y-2.5">
              <h2 className="border-b border-black/[0.08] pb-1.5 text-base font-bold text-[#171717] dark:border-white/[0.1] dark:text-white print:border-neutral-300 print:text-black">
                1. Project Engagement
              </h2>
              <p>
                ADIZ CODEZ agrees to undertake the development and delivery of
                the agreed mobile application project for the Customer.
              </p>
              <p>
                The project will be developed as a cross-platform application,
                intended to provide accessibility across supported Android and
                iOS devices.
              </p>
              <p>
                The development scope, features and functionality will be based
                on the requirements discussed and mutually agreed upon by both
                parties.
              </p>
            </section>

            {/* Section 2 */}
            <section className="space-y-2.5">
              <h2 className="border-b border-black/[0.08] pb-1.5 text-base font-bold text-[#171717] dark:border-white/[0.1] dark:text-white print:border-neutral-300 print:text-black">
                2. Payment Terms &amp; Project Commencement
              </h2>
              <ol className="list-decimal space-y-1.5 pl-5">
                <li>
                  An advance payment of{" "}
                  <strong>30% of the total project cost</strong> is mandatory
                  before development commences.
                </li>
                <li>
                  The project will officially enter the development phase only
                  after the advance payment has been successfully received.
                </li>
                <li>
                  The advance payment confirms the Customer&apos;s acceptance of
                  the project engagement and reserves development resources.
                </li>
                <li>
                  The remaining 70% shall be paid according to the mutually
                  agreed payment schedule, documented before project
                  commencement.
                </li>
                <li>
                  Any additional features or requirements outside the agreed
                  scope may involve additional charges and timelines, subject to
                  mutual approval.
                </li>
              </ol>
              <div className="rounded-xl border-l-4 border-[#0f766e] bg-[#0f766e]/[0.06] px-4 py-3 text-sm dark:border-[#5eead4] dark:bg-[#5eead4]/[0.08] print:border-black print:bg-neutral-100">
                <strong>Important:</strong> No development timeline will
                commence until the initial 30% advance payment has been
                received.
              </div>
            </section>

            {/* Section 3 */}
            <section className="space-y-2.5">
              <h2 className="border-b border-black/[0.08] pb-1.5 text-base font-bold text-[#171717] dark:border-white/[0.1] dark:text-white print:border-neutral-300 print:text-black">
                3. Project Delivery — 30 Days
              </h2>
              <p>
                ADIZ CODEZ commits to completing the agreed development scope
                within <strong>30 calendar days</strong> from the official
                project commencement date.
              </p>
              <p>The delivery commitment includes:</p>
              <ul className="list-disc space-y-1 pl-5">
                <li>Development of the agreed application functionalities.</li>
                <li>Cross-platform compatibility implementation.</li>
                <li>Integration and testing of agreed features.</li>
                <li>Application build preparation.</li>
                <li>Deployment and store-submission assistance.</li>
                <li>Initial delivery and handover.</li>
              </ul>
              <p>
                Delays caused by the Customer&apos;s failure to provide
                necessary information, approvals, content or third-party access,
                as well as circumstances outside the Service Provider&apos;s
                reasonable control, may extend the delivery schedule.
              </p>
            </section>

            {/* Section 4 */}
            <section className="space-y-2.5">
              <h2 className="border-b border-black/[0.08] pb-1.5 text-base font-bold text-[#171717] dark:border-white/[0.1] dark:text-white print:border-neutral-300 print:text-black">
                4. Application Availability &amp; Platform Support
              </h2>
              <p>
                The application will be developed with the intention of
                supporting the following distribution platforms:
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>Google Play Store — Android devices.</li>
                <li>Huawei AppGallery — supported Huawei devices.</li>
                <li>Apple App Store — compatible iPhone devices.</li>
              </ul>
              <p>
                The application will be designed for supported smartphones and
                operating-system versions.
              </p>
              <p className="font-semibold">Platform conditions:</p>
              <ol className="list-decimal space-y-1.5 pl-5">
                <li>
                  Each store has its own developer account requirements, review
                  process and publishing policies.
                </li>
                <li>
                  Store approval and publication are subject to the respective
                  platform&apos;s independent review.
                </li>
                <li>
                  The Customer must provide or arrange the required developer
                  accounts and associated permissions.
                </li>
                <li>
                  Any third-party developer account fees, subscriptions or store
                  charges are the Customer&apos;s responsibility unless
                  otherwise agreed in writing.
                </li>
                <li>
                  ADIZ CODEZ will provide reasonable assistance with application
                  submission and publication.
                </li>
              </ol>
            </section>

            {/* Section 5 */}
            <section className="space-y-2.5">
              <h2 className="border-b border-black/[0.08] pb-1.5 text-base font-bold text-[#171717] dark:border-white/[0.1] dark:text-white print:border-neutral-300 print:text-black">
                5. One-Year Maintenance &amp; Technical Support
              </h2>
              <p>
                ADIZ CODEZ will provide{" "}
                <strong>12 months of maintenance and technical support</strong>{" "}
                from the agreed application launch and handover date.
              </p>
              <p>The maintenance commitment includes:</p>
              <ul className="list-disc space-y-1 pl-5">
                <li>
                  Troubleshooting and correction of reproducible software
                  defects in the agreed deliverables.
                </li>
                <li>Technical assistance for application-related issues.</li>
                <li>Bug fixes and stability improvements.</li>
                <li>
                  Reasonable compatibility updates for supported
                  operating-system versions.
                </li>
                <li>
                  Assistance with application deployment and update releases.
                </li>
                <li>
                  Monitoring and technical guidance concerning application
                  performance.
                </li>
                <li>
                  Support for issues related to the delivered application and
                  its agreed functionality.
                </li>
              </ul>
              <p>
                Maintenance covers the existing agreed project scope. New
                modules, major redesigns, additional integrations and
                substantial feature enhancements will be treated as separate
                development work and quoted independently.
              </p>
            </section>

            {/* Section 6 */}
            <section className="space-y-2.5">
              <h2 className="border-b border-black/[0.08] pb-1.5 text-base font-bold text-[#171717] dark:border-white/[0.1] dark:text-white print:border-neutral-300 print:text-black">
                6. Performance &amp; Concurrent User Capacity
              </h2>
              <p>
                As discussed and agreed, the application will be designed and
                configured to support a target of:
              </p>
              <div className="inline-flex items-center gap-2 rounded-xl border border-[#0f766e]/25 bg-[#0f766e]/10 px-4 py-2 font-bold text-[#0f766e] dark:border-[#5eead4]/25 dark:bg-[#5eead4]/10 dark:text-[#5eead4] print:border-black print:bg-neutral-100 print:text-black">
                <CheckCircle2 className="h-4 w-4 print:hidden" />
                <span>150 concurrent active users.</span>
              </div>
              <p>
                ADIZ CODEZ will implement reasonable application and backend
                optimisations to support this capacity.
              </p>
              <p>
                Performance is subject to the hosting infrastructure, server
                resources, database configuration, network conditions and
                third-party services.
              </p>
              <p>
                The 150-user target is not an unlimited scalability guarantee.
                Additional infrastructure or upgrades may be required if usage
                increases beyond the agreed capacity.
              </p>
            </section>

            {/* Section 7 */}
            <section className="space-y-2.5">
              <h2 className="border-b border-black/[0.08] pb-1.5 text-base font-bold text-[#171717] dark:border-white/[0.1] dark:text-white print:border-neutral-300 print:text-black">
                7. Customer Responsibilities
              </h2>
              <p>The Customer agrees to:</p>
              <ol className="list-decimal space-y-1.5 pl-5">
                <li>
                  Provide accurate project requirements and necessary business
                  information.
                </li>
                <li>
                  Provide content, images, documents and other materials
                  required for development.
                </li>
                <li>Provide timely feedback and approvals.</li>
                <li>Make payments according to the agreed payment schedule.</li>
                <li>
                  Provide required access to developer accounts and third-party
                  services.
                </li>
                <li>
                  Ensure that all submitted content and materials are legally
                  authorised for use.
                </li>
              </ol>
              <p>
                Any delay in fulfilling these responsibilities may affect
                delivery and maintenance schedules.
              </p>
            </section>

            {/* Section 8 */}
            <section className="space-y-2.5">
              <h2 className="border-b border-black/[0.08] pb-1.5 text-base font-bold text-[#171717] dark:border-white/[0.1] dark:text-white print:border-neutral-300 print:text-black">
                8. Hosting, Third-Party Services &amp; Operational Expenses
              </h2>
              <p>
                Unless specifically included in the commercial quotation, the
                following expenses are excluded from the development and
                maintenance commitment:
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>Cloud hosting and server rental.</li>
                <li>Domain and SSL renewal charges.</li>
                <li>Third-party API subscriptions.</li>
                <li>SMS, email and notification service charges.</li>
                <li>Payment gateway transaction fees.</li>
                <li>App-store developer account fees.</li>
                <li>Paid software licences and external service subscriptions.</li>
              </ul>
              <p>
                ADIZ CODEZ will inform the Customer of relevant additional
                expenses before undertaking chargeable services.
              </p>
            </section>

            {/* Section 9 */}
            <section className="space-y-2.5">
              <h2 className="border-b border-black/[0.08] pb-1.5 text-base font-bold text-[#171717] dark:border-white/[0.1] dark:text-white print:border-neutral-300 print:text-black">
                9. Warranty &amp; Exclusions
              </h2>
              <p>
                During the maintenance period, ADIZ CODEZ will address software
                defects attributable to the delivered implementation.
              </p>
              <p>The maintenance commitment does not cover:</p>
              <ul className="list-disc space-y-1 pl-5">
                <li>
                  Issues caused by unauthorised modifications by third parties.
                </li>
                <li>Customer-side misuse or unauthorised access.</li>
                <li>Failures of external hosting or third-party providers.</li>
                <li>Changes in third-party policies or services.</li>
                <li>New features or functionality not included in the original scope.</li>
                <li>
                  Issues resulting from unsupported devices or operating-system
                  versions.
                </li>
              </ul>
              <p>
                ADIZ CODEZ will make reasonable efforts to diagnose and assist
                with issues within its control.
              </p>
            </section>

            {/* Section 10 */}
            <section className="space-y-2.5">
              <h2 className="border-b border-black/[0.08] pb-1.5 text-base font-bold text-[#171717] dark:border-white/[0.1] dark:text-white print:border-neutral-300 print:text-black">
                10. Confidentiality &amp; Customer Data
              </h2>
              <p>
                Both parties agree to maintain the confidentiality of business
                information, credentials and project-related materials.
              </p>
              <p>
                Customer information will be used only for legitimate project
                development, verification and support purposes.
              </p>
              <p className="inline-flex items-start gap-2 rounded-xl border border-black/[0.08] bg-[#f7f7f5] px-3.5 py-2.5 dark:border-white/[0.1] dark:bg-[#1c1e22] print:border-neutral-300 print:bg-neutral-50">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0f766e] dark:text-[#5eead4] print:hidden" />
                <span>
                  Sensitive identity documents, including Aadhaar information,
                  will not be reproduced in public-facing project documents or
                  disclosed unnecessarily.
                </span>
              </p>
              <p>
                The Customer is responsible for ensuring that the information
                and content provided for the application are accurate and
                lawfully usable.
              </p>
            </section>

            {/* Section 11 */}
            <section className="space-y-2.5">
              <h2 className="border-b border-black/[0.08] pb-1.5 text-base font-bold text-[#171717] dark:border-white/[0.1] dark:text-white print:border-neutral-300 print:text-black">
                11. Intellectual Property &amp; Project Handover
              </h2>
              <p>
                Upon receipt of all agreed project payments, the Customer will
                receive the agreed final project deliverables and ownership
                rights in the customer-specific work, subject to any third-party
                licences, open-source components and separately identified
                pre-existing tools or materials.
              </p>
              <p>
                Any source-code handover, repository access, credentials and
                deployment documentation will be provided as agreed in the
                project scope.
              </p>
            </section>

            {/* Section 12 */}
            <section className="space-y-2.5">
              <h2 className="border-b border-black/[0.08] pb-1.5 text-base font-bold text-[#171717] dark:border-white/[0.1] dark:text-white print:border-neutral-300 print:text-black">
                12. Cancellation &amp; Dispute Resolution
              </h2>
              <p>
                If either party wishes to terminate the engagement, written
                communication must be provided.
              </p>
              <p>
                Payments, completed development work and any applicable refund
                or cancellation obligations will be settled based on the agreed
                commercial terms and applicable law.
              </p>
              <p>
                Both parties shall first attempt to resolve disputes through
                mutual discussion. If resolution is unsuccessful, the matter
                shall be handled under the applicable laws of India, subject to
                the agreed jurisdiction.
              </p>
            </section>

            {/* Section 13 */}
            <section className="space-y-3">
              <h2 className="border-b border-black/[0.08] pb-1.5 text-base font-bold text-[#171717] dark:border-white/[0.1] dark:text-white print:border-neutral-300 print:text-black">
                13. Agreement &amp; Acceptance
              </h2>
              <p>
                By signing below, both parties acknowledge that they have read,
                understood and accepted the terms and conditions stated in this
                agreement.
              </p>
              <p>
                The project will officially commence only after receipt of the
                mandatory 30% advance payment.
              </p>

              {/* Signature Blocks */}
              <div className="mt-6 grid break-inside-avoid grid-cols-1 gap-5 pt-2 sm:grid-cols-2 print:grid-cols-2">
                <div className="rounded-2xl border border-black/[0.12] bg-[#f7f7f5] p-5 dark:border-white/[0.12] dark:bg-[#1c1e22] print:rounded-lg print:border-neutral-400 print:bg-white">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#171717] dark:text-white print:text-black">
                    For ADIZ CODEZ
                  </p>
                  <div className="mt-4 space-y-4 text-xs sm:text-sm">
                    <div className="flex items-end gap-2">
                      <span className="shrink-0 text-[#62666f] dark:text-[#a3a7b0] print:text-neutral-700">
                        Authorised Representative:
                      </span>
                      <span className="flex-1 border-b border-black/30 dark:border-white/30 print:border-black/50" />
                    </div>
                    <div className="flex items-end gap-2">
                      <span className="shrink-0 text-[#62666f] dark:text-[#a3a7b0] print:text-neutral-700">
                        Designation:
                      </span>
                      <span className="flex-1 border-b border-black/30 dark:border-white/30 print:border-black/50" />
                    </div>
                    <div className="flex items-end gap-2">
                      <span className="shrink-0 text-[#62666f] dark:text-[#a3a7b0] print:text-neutral-700">
                        Signature:
                      </span>
                      <span className="flex-1 border-b border-black/30 dark:border-white/30 print:border-black/50" />
                    </div>
                    <div className="flex items-end gap-2">
                      <span className="shrink-0 text-[#62666f] dark:text-[#a3a7b0] print:text-neutral-700">
                        Date:
                      </span>
                      <span className="flex-1 border-b border-black/30 dark:border-white/30 print:border-black/50" />
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-black/[0.12] bg-[#f7f7f5] p-5 dark:border-white/[0.12] dark:bg-[#1c1e22] print:rounded-lg print:border-neutral-400 print:bg-white">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#171717] dark:text-white print:text-black">
                    Customer Acceptance
                  </p>
                  <div className="mt-4 space-y-4 text-xs sm:text-sm">
                    <div>
                      <span className="text-[#62666f] dark:text-[#a3a7b0] print:text-neutral-700">
                        Customer Name:{" "}
                      </span>
                      <span className="font-semibold">Mr. Udhayakumar R</span>
                    </div>
                    <div className="flex items-end gap-2 pt-3">
                      <span className="shrink-0 text-[#62666f] dark:text-[#a3a7b0] print:text-neutral-700">
                        Signature:
                      </span>
                      <span className="flex-1 border-b border-black/30 dark:border-white/30 print:border-black/50" />
                    </div>
                    <div className="flex items-end gap-2">
                      <span className="shrink-0 text-[#62666f] dark:text-[#a3a7b0] print:text-neutral-700">
                        Date:
                      </span>
                      <span className="flex-1 border-b border-black/30 dark:border-white/30 print:border-black/50" />
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Document Footer */}
          <footer className="mt-10 border-t border-black/[0.08] pt-6 text-center text-xs text-[#62666f] dark:border-white/[0.1] dark:text-[#a3a7b0] print:mt-8 print:border-neutral-300 print:text-neutral-600">
            <p className="font-bold text-[#171717] dark:text-white print:text-black">
              ADIZ CODEZ
            </p>
            <p className="mt-1 italic">
              Building Digital Solutions. Delivering Reliable Technology.
            </p>
            <p className="mt-1">https://www.adizcodez.com</p>
          </footer>
        </article>
      </main>
    </div>
  );
}
