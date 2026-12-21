import { TopBar } from "@/components/public/top-bar";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { MedNexaFloatingWidget } from "@/components/ai/mednexa-floating-widget";

export default function PublicLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden">
      <TopBar />
      <SiteHeader />
      <main className="flex-1 overflow-x-hidden">{children}</main>
      <SiteFooter />
      {/* Floating MedNexa chatbot on public pages (hero / landing / etc.) */}
      <MedNexaFloatingWidget />
    </div>
  );
}