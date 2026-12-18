import { FeatureGrid } from '../components/landing/FeatureGrid';
import { FinalCTA } from '../components/landing/FinalCTA';
import { Footer } from '../components/landing/Footer';
import { Hero } from '../components/landing/Hero';
import { Navbar } from '../components/landing/Navbar';
import { PrimitivesGrid } from '../components/landing/PrimitivesGrid';
import { Security } from '../components/landing/Security';
import { StackMarquee } from '../components/landing/StackMarquee';
import { Steps } from '../components/landing/Steps';
import { Testimonial } from '../components/landing/Testimonial';
import { Toast } from '../components/landing/Toast';

export function LandingPage() {
  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#0b0b0c] text-white selection:bg-[#5b3cf0]/40 selection:text-white">
      <Navbar />
      <Toast />
      <main>
        <Hero />
        <Steps />
        <StackMarquee />
        <FeatureGrid />
        <Testimonial />
        <PrimitivesGrid />
        <Security />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  );
}
