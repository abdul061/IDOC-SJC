import type { Metadata } from "next";
import UdhayaAgreement from "../../../components/agreements/UdhayaAgreement";

export const metadata: Metadata = {
  title: "Customer Agreement — Mr. Udhayakumar R (AC/2026/UDH/001)",
  description:
    "ADIZ CODEZ Software Development & Maintenance Agreement for Mr. Udhayakumar R (Reference: AC/2026/UDH/001).",
};

export default function UdhayaAgreementPage() {
  return <UdhayaAgreement />;
}
