import Link from "next/link";
import Image from "next/image";
import Header from "@/components/header/Header";

export const metadata = {
  title: "Terms of Service - Mimosa Messenger",
  description: "Terms of Service for Mimosa Messenger. Read our terms and conditions for using the platform.",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-blue-900">
      <Header variant="landing" />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg p-6 sm:p-10">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-2">
            Terms of Service
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-8">
            Last updated: March 12, 2026
          </p>

          <div className="prose prose-gray dark:prose-invert max-w-none space-y-8 text-sm sm:text-base text-gray-700 dark:text-gray-300 leading-relaxed">
            <section>
              <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mb-3">1. Acceptance of Terms</h2>
              <p>
                By accessing or using Mimosa Messenger (&quot;the Service&quot;), operated by Mimosa Messenger (&quot;we,&quot; &quot;us,&quot; or &quot;our&quot;), you agree to be bound by these Terms of Service. If you do not agree to these terms, you may not use the Service.
              </p>
            </section>

            <section>
              <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mb-3">2. Description of Service</h2>
              <p>
                Mimosa Messenger is a social media management platform that enables users to manage their social media presence, schedule posts, create campaigns, connect workspaces, and streamline their digital workflow. The Service may include features such as post scheduling, analytics, automated messaging, and third-party platform integrations.
              </p>
            </section>

            <section>
              <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mb-3">3. Account Registration</h2>
              <p>To use the Service, you must:</p>
              <ul className="list-disc pl-5 space-y-1 mt-2">
                <li>Create an account with accurate and complete information.</li>
                <li>Be at least 18 years old or have parental consent.</li>
                <li>Maintain the confidentiality of your account credentials.</li>
                <li>Notify us immediately of any unauthorized use of your account.</li>
              </ul>
              <p className="mt-2">You are responsible for all activity that occurs under your account.</p>
            </section>

            <section>
              <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mb-3">4. Acceptable Use</h2>
              <p>You agree not to use the Service to:</p>
              <ul className="list-disc pl-5 space-y-1 mt-2">
                <li>Violate any applicable laws or regulations.</li>
                <li>Send spam, unsolicited messages, or engage in harassment.</li>
                <li>Impersonate any person or entity.</li>
                <li>Upload malicious software, viruses, or harmful content.</li>
                <li>Attempt to gain unauthorized access to any part of the Service.</li>
                <li>Circumvent or manipulate rate limits, security features, or access controls.</li>
                <li>Violate the terms of service of any third-party platform integrated with the Service, including but not limited to LinkedIn.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mb-3">5. Third-Party Integrations</h2>
              <p>
                The Service integrates with third-party platforms (such as LinkedIn and other social media services). Your use of these integrations is subject to the respective platform&apos;s terms of service and privacy policies. We are not responsible for the actions, content, or policies of third-party services.
              </p>
            </section>

            <section>
              <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mb-3">6. Intellectual Property</h2>
              <p>
                All content, features, and functionality of the Service — including but not limited to text, graphics, logos, software, and design — are the exclusive property of Mimosa Messenger and are protected by intellectual property laws. You may not copy, modify, distribute, or reverse-engineer any part of the Service without our written consent.
              </p>
            </section>

            <section>
              <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mb-3">7. User Content</h2>
              <p>
                You retain ownership of any content you create, upload, or share through the Service. By using the Service, you grant us a limited, non-exclusive license to store, process, and transmit your content solely for the purpose of providing the Service to you. We will not sell or share your content with third parties except as necessary to operate the Service.
              </p>
            </section>

            <section>
              <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mb-3">8. Privacy</h2>
              <p>
                Your use of the Service is also governed by our <Link href="/privacy" className="text-blue-600 dark:text-blue-400 hover:underline">Privacy Policy</Link>, which describes how we collect, use, and protect your personal information.
              </p>
            </section>

            <section>
              <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mb-3">9. Service Availability &amp; Modifications</h2>
              <p>
                We strive to maintain the Service&apos;s availability but do not guarantee uninterrupted or error-free operation. We reserve the right to modify, suspend, or discontinue any part of the Service at any time, with or without notice. We are not liable for any modification, suspension, or discontinuation of the Service.
              </p>
            </section>

            <section>
              <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mb-3">10. Limitation of Liability</h2>
              <p>
                To the maximum extent permitted by law, Mimosa Messenger shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of the Service. Our total liability to you for any claims arising from these Terms or your use of the Service shall not exceed the amount you have paid us in the twelve (12) months preceding the claim.
              </p>
            </section>

            <section>
              <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mb-3">11. Termination</h2>
              <p>
                We may suspend or terminate your access to the Service at any time, with or without cause, and with or without notice. Upon termination, your right to use the Service will immediately cease. You may delete your account at any time through the platform settings. Provisions that by their nature should survive termination will remain in effect.
              </p>
            </section>

            <section>
              <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mb-3">12. Disclaimer of Warranties</h2>
              <p>
                The Service is provided &quot;as is&quot; and &quot;as available&quot; without warranties of any kind, either express or implied, including but not limited to implied warranties of merchantability, fitness for a particular purpose, and non-infringement.
              </p>
            </section>

            <section>
              <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mb-3">13. Changes to Terms</h2>
              <p>
                We reserve the right to update these Terms of Service at any time. We will notify you of material changes by posting the updated terms on the Service and updating the &quot;Last updated&quot; date. Your continued use of the Service after changes are posted constitutes acceptance of the revised terms.
              </p>
            </section>

            <section>
              <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mb-3">14. Governing Law</h2>
              <p>
                These Terms shall be governed by and construed in accordance with the laws of the United States, without regard to conflict of law provisions.
              </p>
            </section>

            <section>
              <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mb-3">15. Contact</h2>
              <p>
                If you have any questions about these Terms of Service, please contact us at{" "}
                <a href="mailto:support@mimosamessenger.com" className="text-blue-600 dark:text-blue-400 hover:underline">
                  support@mimosamessenger.com
                </a>.
              </p>
            </section>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 dark:border-gray-700 mt-12 sm:mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="flex flex-col sm:flex-row justify-between items-center">
            <div className="flex items-center space-x-2 mb-4 sm:mb-0">
              <span className="text-lg font-bold text-gray-900 dark:text-white">Mimosa</span>
              <Image src="/mimosa-color.svg" alt="Mimosa Messenger Logo" width={24} height={24} />
              <span className="text-lg font-bold text-gray-900 dark:text-white">Messenger</span>
            </div>
            <div className="flex flex-wrap justify-center sm:justify-end space-x-4 sm:space-x-6 text-xs sm:text-sm text-gray-600 dark:text-gray-400">
              <Link href="/privacy" className="hover:text-gray-900 dark:hover:text-white mb-2 sm:mb-0">Privacy Policy</Link>
              <Link href="/terms" className="hover:text-gray-900 dark:hover:text-white mb-2 sm:mb-0">Terms of Service</Link>
              <Link href="/contact" className="hover:text-gray-900 dark:hover:text-white mb-2 sm:mb-0">Contact</Link>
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
