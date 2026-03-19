import Image from "next/image";
import Link from "next/link";
import Header from "./header/Header";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-blue-900">
      <Header variant="landing" />

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-20">
        <div className="text-center">
          <h1 className="text-3xl sm:text-4xl lg:text-6xl font-bold text-gray-900 dark:text-white mb-4 sm:mb-6 leading-tight">
            Welcome to{" "}
            <span className="gradient-text block sm:inline">
              Mimosa Messenger
            </span>
          </h1>
          <p className="text-base sm:text-lg lg:text-xl text-gray-600 dark:text-gray-300 mb-6 sm:mb-8 max-w-3xl mx-auto px-2 sm:px-0">
            The modern platform for managing your social media presence, connecting workspaces, 
            and streamlining your digital workflow.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
            <Link
              href="/auth/signup"
              className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg font-medium text-lg transition-colors w-full sm:w-auto"
            >
              Start Your Journey
            </Link>
            <Link
              href="/auth/signin"
              className="border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 px-8 py-3 rounded-lg font-medium text-lg transition-colors w-full sm:w-auto"
            >
              Sign In
            </Link>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 mt-12 sm:mt-16 lg:mt-20">
          <div className="bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-xl shadow-lg">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center mb-3 sm:mb-4">
              <Image
                aria-hidden
                src="/window.svg"
                alt="Workspace icon"
                width={20}
                height={20}
                className="dark:invert sm:w-6 sm:h-6"
              />
            </div>
            <h3 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white mb-2 sm:mb-3">
              Workspace Management
            </h3>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 leading-relaxed">
              Create and manage multiple workspaces for different projects and teams. 
              Keep your work organized and accessible.
            </p>
          </div>

          <div className="bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-xl shadow-lg">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-purple-100 dark:bg-purple-900 rounded-lg flex items-center justify-center mb-3 sm:mb-4">
              <Image
                aria-hidden
                src="/globe.svg"
                alt="Social Media icon"
                width={20}
                height={20}
                className="dark:invert sm:w-6 sm:h-6"
              />
            </div>
            <h3 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white mb-2 sm:mb-3">
              Social Media Integration
            </h3>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 leading-relaxed">
              Connect your LinkedIn and other social media accounts. 
              Manage your online presence from one unified platform.
            </p>
          </div>

          <div className="bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-xl shadow-lg">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center mb-3 sm:mb-4">
              <Image
                aria-hidden
                src="/file.svg"
                alt="Analytics icon"
                width={20}
                height={20}
                className="dark:invert sm:w-6 sm:h-6"
              />
            </div>
            <h3 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white mb-2 sm:mb-3">
              Advanced Analytics
            </h3>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 leading-relaxed">
              Get insights into your social media performance and workspace activity. 
              Make data-driven decisions.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 dark:border-gray-700 mt-12 sm:mt-16 lg:mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="flex flex-col sm:flex-row justify-between items-center">
            <div className="flex items-center space-x-2 mb-4 sm:mb-0">
              <span className="text-lg font-bold text-gray-900 dark:text-white">Mimosa</span>
              <Image
                src="/mimosa-color.svg"
                alt="Mimosa Messenger Logo"
                width={24}
                height={24}
              />
              <span className="text-lg font-bold text-gray-900 dark:text-white">Messenger</span>
            </div>
            <div className="flex flex-wrap justify-center sm:justify-end space-x-4 sm:space-x-6 text-xs sm:text-sm text-gray-600 dark:text-gray-400">
              <Link href="/privacy" className="hover:text-gray-900 dark:hover:text-white mb-2 sm:mb-0">
                Privacy Policy
              </Link>
              <Link href="/terms" className="hover:text-gray-900 dark:hover:text-white mb-2 sm:mb-0">
                Terms of Service
              </Link>
              <Link href="/contact" className="hover:text-gray-900 dark:hover:text-white mb-2 sm:mb-0">
                Contact
              </Link>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 text-center text-xs sm:text-sm text-gray-500">
            © {new Date().getFullYear()} Mimosa Messenger. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}