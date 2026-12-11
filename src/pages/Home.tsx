import { Community } from "@/components/landing/Community";
import { Hero } from "@/components/landing/Hero";
import { RookFeature } from "@/components/landing/RookFeature";
import { WalterFeature } from "@/components/landing/WalterFeature";
import { LandingStyles } from "@/components/landing/LandingStyles";
import { BringYourKeys, BuiltOnSupabase, Footer, Guards, Showcase } from "@/components/landing/Sections";
import { sans } from "@/components/landing/styles";
import { useFeaturedAd } from "@/components/landing/useFeaturedAd";

export default function Home() {
  const { ad } = useFeaturedAd();

  return (
    <div
      className="min-h-screen overflow-x-hidden bg-background text-foreground antialiased selection:bg-rec/40"
      style={sans}
    >
      <LandingStyles />
      <Hero ad={ad} />
      <main>
        <RookFeature />
        <WalterFeature />
        <Showcase ad={ad} />
        <Community />
        <Guards />
        <BringYourKeys />
        <BuiltOnSupabase />
      </main>
      <Footer />
    </div>
  );
}
