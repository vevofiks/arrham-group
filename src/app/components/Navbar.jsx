"use client";

import Image from "next/image";
import { navLinks } from "../data";
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Menu, X, ChevronDown, ChevronUp, ShoppingCart } from "lucide-react";
import { Montserrat as MontserratFont } from "next/font/google";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useStore } from "./StoreProvider";

const montserrat = MontserratFont({
  subsets: ["latin"],
  variable: "--font-montserrat",
});

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [openDropdown, setDropdown] = useState(null);

  const router = useRouter();
  const pathname = usePathname();
  const { cartCount } = useStore();

  console.log("Current Pathname:", pathname);

  const toggleDropdown = (name) => {
    setDropdown((prev) => (prev === name ? null : name));
  };

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      setIsScrolled(scrollTop > 50);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navbarVariants = {
    transparent: {
      backgroundColor: "rgba(0, 0, 0, 0)",
      backdropFilter: "blur(0px)",
      transition: { duration: 0.3 },
    },
    solid: {
      backgroundColor: "transparent",
      backdropFilter: "blur(10px)",
      transition: { duration: 0.3 },
    },
  };

  const mobileMenuVariants = {
    closed: {
      opacity: 0,
      height: 0,
      transition: {
        duration: 0.3,
        when: "afterChildren",
      },
    },
    open: {
      opacity: 1,
      height: "auto",
      transition: {
        duration: 0.3,
        when: "beforeChildren",
        staggerChildren: 0.1,
      },
    },
  };

  const handleLinkClick = (path, href) => {
    if (pathname === path) {
      const element = document.getElementById(href);
      if (element) {
        element.scrollIntoView({ behavior: "smooth" });
      }
      setTimeout(() => setIsMobileMenuOpen(false), 300);
    } else {
      sessionStorage.setItem("scroll-target", href);
      router.push(path);
      setIsMobileMenuOpen(false);
    }
  };

  return (
    <>
      <motion.nav
        variants={navbarVariants}
        animate={isScrolled ? "solid" : "transparent"}
        // ✅ FIXED: Lowered Main Navbar to z-30 (Modal is z-100)
        className={`fixed top-0 left-0 right-0 z-30 px-10 md:px-24 py-8 transition-all duration-300  ${isScrolled ? "shadow-lg border-b-lgreen" : ""
          }`}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between ">
          <motion.a
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="text-2xl font-bold text-white cursor-pointer relative block"
            href="/"
          >
            <div className="relative z-10">
              <Image
                src="/logo.png"
                alt="logo"
                width={50}
                height={50}
                className="block"
              />
            </div>

            <div
              className="absolute inset-0 z-20 pointer-events-none"
              style={{
                maskImage: "url('/logo.png')",
                WebkitMaskImage: "url('/logo.png')",
                maskMode: "alpha",
                WebkitMaskMode: "alpha",
                maskRepeat: "no-repeat",
                WebkitMaskRepeat: "no-repeat",
                maskSize: "contain",
                WebkitMaskSize: "contain",
                maskPosition: "center",
                WebkitMaskPosition: "center",
              }}
            >
              {/* Changes here: 
       1. Changed 'bg-linear-to-r' to 'bg-linear-to-t' (bottom to top linear)
       2. Removed '-skew-x-25' for a cleaner vertical scan
    */}
              <div
                className="bg-linear-to-t from-transparent via-white/80 to-transparent 
      animate-sheen-auto"
              ></div>
            </div>
          </motion.a>

          <div className="hidden md:flex items-center space-x-8">
            {navLinks.map((link, index) => (
              <div key={link.name} className="relative">
                <motion.button
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleLinkClick(link.path, link.href)}
                  className={`${montserrat.className} ${pathname === "/about-us/arrham-healthcare-bahrain"
                      ? "text-black/50"
                      : "text-white"
                    } flex items-center gap-1 cursor-pointer hover:text-lgreen font-medium transition-colors duration-200`}
                >
                  {link.name}
                  {link.subLinks && (
                    <span className="text-xs">
                      {openDropdown === link.name ? (
                        <ChevronUp onClick={() => toggleDropdown(null)} />
                      ) : (
                        <ChevronDown
                          onClick={() => toggleDropdown(link.name)}
                        />
                      )}
                    </span>
                  )}
                </motion.button>

                {link.subLinks && openDropdown === link.name && (
                  // ✅ FIXED: Lowered Dropdown to z-40.
                  // It is higher than Navbar (z-30) but lower than Modal (z-100)
                  <div className="absolute left-0 mt-2 bg-black text-white  rounded-lg shadow-lg w-56 border border-white/20 z-40">
                    {link.subLinks.map((sub) => (
                      <a
                        key={sub.name}
                        href={sub.href}
                        className={`${montserrat.className} block px-4 py-2 text-sm hover:bg-lgreen/20 hover:text-lgreen`}
                        onClick={(e) => {
                          e.preventDefault();
                          handleLinkClick(link.path, sub.href);
                          setDropdown(null);
                        }}
                      >
                        {sub.name}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <Link
              href="/store/cart"
              className="relative inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 p-2 text-white hover:border-[#2ec9a2] hover:text-[#2ec9a2] transition"
              aria-label="Open shopping cart"
            >
              <ShoppingCart className="h-4 w-4" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#2ec9a2] px-1 text-[10px] font-bold text-black">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>

          <div className="md:hidden flex items-center gap-2">
            <Link
              href="/store/cart"
              className="relative inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/5 p-2 text-white"
              aria-label="Open shopping cart"
            >
              <ShoppingCart className="h-4 w-4" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#2ec9a2] px-1 text-[10px] font-bold text-black">
                  {cartCount}
                </span>
              )}
            </Link>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="text-white p-2 rounded-lg hover:bg-black/10 transition-colors"
              aria-label="Toggle mobile menu"
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </motion.button>
          </div>
        </div>

        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              variants={mobileMenuVariants}
              initial="closed"
              animate="open"
              exit="closed"
              // ✅ FIXED: Mobile menu z-30 (Matches main navbar)
              className="md:hidden overflow-hidden bg-black border-[0.2px] border-white mt-4 rounded-lg shadow-lg z-30"
            >
              <div className="px-4 py-2 space-y-1">
                {navLinks.map((link) => (
                  <div key={link.name}>
                    <button
                      onClick={() => {
                        if (link.subLinks) {
                          toggleDropdown(link.name);
                        } else {
                          handleLinkClick(link.path, link.href);
                        }
                      }}
                      className={`${montserrat.className} flex justify-between cursor-pointer items-center w-full px-4 py-3 text-white hover:text-lgreen font-medium hover:bg-lgreen/10 rounded-lg`}
                    >
                      {link.name}
                      {link.subLinks && (
                        <span className="text-xs">
                          {openDropdown === link.name ? (
                            <ChevronUp />
                          ) : (
                            <ChevronDown />
                          )}
                        </span>
                      )}
                    </button>

                    {link.subLinks && openDropdown === link.name && (
                      <div className="ml-4 mt-1 space-y-1">
                        {link.subLinks.map((sub) => (
                          <a
                            key={sub.name}
                            href={sub.href}
                            className="block px-4 py-2 text-sm text-white hover:text-lgreen hover:bg-lgreen/10 rounded-lg"
                            onClick={(e) => {
                              e.preventDefault();
                              handleLinkClick(link.path, sub.href);
                            }}
                          >
                            {sub.name}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>
    </>
  );
};

export default Navbar;
