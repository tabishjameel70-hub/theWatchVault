import React from 'react';
import { Link } from 'react-router-dom';
import heroImage from '../assets/LuxuryGoldChronographWatch.png';

const Hero = () => {
  return (
    <section className="w-full bg-[#F3EBE0] min-h-[550px] flex items-center relative overflow-hidden">
      <div className="w-full max-w-7xl mx-auto pl-8 md:pl-16 pr-0 grid grid-cols-1 md:grid-cols-2 items-center h-full">
        
        {/* Left Content: Staggered Text & Call to Action */}
        <div className="py-16 md:py-24 z-10 pr-8">
          <p
            style={{ animationDelay: '0.1s' }}
            className="text-[#C19B68] text-[11px] md:text-xs font-bold tracking-[0.25em] uppercase mb-4 animate-fade-up"
          >
            Premium Watches - Authentic - Global
          </p>
          
          <h1
            style={{ animationDelay: '0.25s' }}
            className="text-4xl md:text-5xl lg:text-6xl font-serif text-[#2D3332] leading-[1.15] mb-5 animate-fade-up"
          >
            Timeless Elegance <br /> On Your Wrist
          </h1>
          
          <p
            style={{ animationDelay: '0.4s' }}
            className="text-gray-500 text-sm md:text-base mb-8 max-w-sm animate-fade-up"
          >
            Luxury isn&apos;t just a style, it&apos;s a statement.
          </p>
          
          <div style={{ animationDelay: '0.55s' }} className="animate-fade-up">
            <Link
              to="/shop-collection"
              className="group bg-[#C49B66] hover:bg-[#B08A58] text-white px-7 py-3 rounded text-sm font-medium transition-all duration-300 w-fit flex items-center gap-2 shadow-sm hover:shadow-md active:scale-[0.98]"
            >
              <span>Shop Collection</span>
              <span className="text-base leading-none transition-transform duration-300 group-hover:translate-x-1">
                &rarr;
              </span>
            </Link>
          </div>
        </div>

        {/* Right Content: Hero Image */}
        <div className="absolute right-0 top-0 w-full md:w-[100%] h-full z-0 hidden md:block">
          <img 
            src={heroImage} 
            alt="Luxury Watch in Box" 
            className="w-full h-full object-cover object-left transition-transform duration-1000 ease-out scale-100 hover:scale-[1.02]"
          />
        </div>
      </div>
    </section>
  );
};

export default Hero;