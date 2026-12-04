
import Navbar from "@/components/layout/Navbar";
import Hero from "@/components/homepage/Hero";
import FeaturedCategories from "@/components/homepage/FeaturedCategories";
import BestSellers from "@/components/homepage/BestSellers";

import WhyChoose from "@/components/homepage/WhyChoose";
import HowItWorks from "@/components/homepage/HowItWorks";
import Testimonials from "@/components/homepage/Testimonials";
import PortfolioPreview from "@/components/homepage/PortfolioPreview";
import CallToAction from "@/components/homepage/CallToAction";
import { getHomepageContent } from "@/lib/homepage-content";
import { connection } from "next/server";



export default async function HomePage() {
  await connection();
  const { photos, rating, reviews } = await getHomepageContent();

  return (
    <div className="min-h-screen bg-[#F9F6F2] text-[#2C2320] flex flex-col">


      {/* 1. Top Brand Navigation Bar */}
      <Navbar />

      <main className="flex-grow">

     <Hero photos={photos} rating={rating} />

<BestSellers />

     <FeaturedCategories />



     <WhyChoose />

     <HowItWorks />

     <Testimonials reviews={reviews} />

     <PortfolioPreview />



      </main>

    <CallToAction />


  </div>
 )
}
