export default function Footer() {
  return (
    <footer className="footer-main bg-white">
      <div className="mx-auto footer-inner">
        <div className="flex flex-col items-center gap-10">
          {/* Logo Section */}
          <div className="flex flex-col items-center gap-2">
            <img
              src="../../public/logo.png"
              alt="With Regards - It's giving...more than a gift"
              className="w-auto h-auto max-w-[300px] object-contain"
            />
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4 text-center">
            <a
              href="#"
              className="text-[#322D29] hover:text-[#9D3567] transition-colors duration-300 font-nunito text-lg font-medium"
            >
              Gifting Guide
            </a>
            <a
              href="#"
              className="text-[#322D29] hover:text-[#9D3567] transition-colors duration-300 font-nunito text-lg font-medium"
            >
              Occasions
            </a>
            <a
              href="#"
              className="text-[#322D29] hover:text-[#9D3567] transition-colors duration-300 font-nunito text-lg font-medium"
            >
              Privacy
            </a>
            <a
              href="#"
              className="text-[#322D29] hover:text-[#9D3567] transition-colors duration-300 font-nunito text-lg font-medium"
            >
              Terms
            </a>
            <a
              href="#"
              className="text-[#322D29] hover:text-[#9D3567] transition-colors duration-300 font-nunito text-lg font-medium"
            >
              Contact
            </a>
            <a
              href="#"
              className="text-[#322D29] hover:text-[#9D3567] transition-colors duration-300 font-nunito text-lg font-medium"
            >
              About Us
            </a>
          </nav>

          {/* Copyright */}
          <div className="text-cente">
            <p className="text-[#322D29] text-sm font-nunito opacity-60">
              © 2024 With Regards. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
