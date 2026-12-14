import React from 'react';
import { Outlet } from 'react-router-dom';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

const GLOBAL_BACKDROP_IMAGE =
  'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1920&q=85';

export const MainLayout: React.FC = () => {
  return (
    <div className="relative flex min-h-screen flex-col text-[#20231F]">
      {/* Persistent full-screen scenic travel backdrop across all tabs */}
      <div
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#FAF9F6]"
        aria-hidden="true"
      >
        <img
          src={GLOBAL_BACKDROP_IMAGE}
          alt=""
          className="animate-veyra-ken-burns h-full w-full object-cover opacity-20"
        />
        <div className="absolute inset-0 bg-[#FAF9F6]/80 backdrop-blur-[1px]" />
      </div>

      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};
