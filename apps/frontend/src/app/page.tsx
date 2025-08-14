import { Header } from '@/components/layout/header';
import Image from 'next/image';
import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#FDF0E1] text-[#2F2F2F]">
      <Header  />
      <main>
        {/* Hero Section */}
        <section className="flex flex-col items-center justify-center py-20 px-4 text-center mt-4">
          <h1 className="text-6xl font-extrabold text-[#333] mb-4">Cuisine Clement</h1>
          <p className="text-xl text-[#555] mb-8">
            Passie voor het pure. Gedreven door smaak.
          </p>
          <button className="px-8 py-3 bg-[#333] text-white font-semibold rounded-lg shadow-md hover:bg-[#555] transition-colors">
            Ontdek ons aanbod
          </button>
        </section>

        {/* In de kijker Section */}
        <section className="px-4 py-12">
          <div className="container mx-auto bg-[#FCEFDF] rounded-xl shadow-lg p-8">
            <h2 className="text-2xl font-bold mb-6">In de kijker</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
              {/* Placeholder Product Card 1 */}
              <div className="bg-white rounded-lg shadow-md overflow-hidden">
                <Image src="/images/raclette.jpg" alt="Raclette de Savoie" width={200} height={150} layout="responsive" className="rounded-t-lg" />
                <div className="p-4">
                  <h3 className="font-semibold text-lg">Raclette de Savoie</h3>
                </div>
              </div>
              {/* Placeholder Product Card 2 */}
              <div className="bg-white rounded-lg shadow-md overflow-hidden">
                <Image src="/images/kaasplank.jpg" alt="Kaasplank &apos;Parisian&apos;" width={200} height={150} layout="responsive" className="rounded-t-lg" />
                <div className="p-4">
                  <h3 className="font-semibold text-lg">Kaasplank &apos;Parisian&apos;</h3>
                </div>
              </div>
              {/* Placeholder Product Card 3 */}
              <div className="bg-white rounded-lg shadow-md overflow-hidden">
                <Image src="/images/ossobuco.jpg" alt="Ossobuco van Lecce" width={200} height={150} layout="responsive" className="rounded-t-lg" />
                <div className="p-4">
                  <h3 className="font-semibold text-lg">Ossobuco van Lecce</h3>
                </div>
              </div>21
              {/* Placeholder Product Card 4 */}
              <div className="bg-white rounded-lg shadow-md overflow-hidden">
                <Image src="/images/beef-wellington.jpg" alt="Beef wellington" width={200} height={150} layout="responsive" className="rounded-t-lg" />
                <div className="p-4">
                  <h3 className="font-semibold text-lg">Beef wellington</h3>
                </div>
              </div>
              {/* Placeholder Product Card 5 */}
              <div className="bg-white rounded-lg shadow-md overflow-hidden">
                <Image src="/images/mosselen.jpg" alt="Mosselen" width={200} height={150} layout="responsive" className="rounded-t-lg" />
                <div className="p-4">
                  <h3 className="font-semibold text-lg">Mosselen</h3>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Een greep uit het aanbod Section */}
        <section className="px-4 py-12">
          <div className="container mx-auto bg-[#FCEFDF] rounded-xl shadow-lg p-8">
            <h2 className="text-2xl font-bold mb-6">Een greep uit het aanbod</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Category Card 1: Kazen */}
              <div className="bg-white rounded-lg shadow-md overflow-hidden text-center">
                <Image src="/images/kaas.jpg" alt="Kazen" width={300} height={200} layout="responsive" className="rounded-t-lg" />
                <div className="p-4">
                  <h3 className="font-semibold text-xl mb-2">Kazen</h3>
                  <p className="text-sm text-gray-500 mb-4">(Brie)</p>
                  <Link href="/kazen" className="inline-block px-6 py-2 border border-[#333] text-[#333] rounded-lg hover:bg-[#333] hover:text-white transition-colors">
                    Ontdekken!
                  </Link>
                </div>
              </div>
              {/* Category Card 2: Warme gerechten */}
              <div className="bg-white rounded-lg shadow-md overflow-hidden text-center">
                <Image src="/images/rode-curry.jpg" alt="Warme gerechten" width={300} height={200} layout="responsive" className="rounded-t-lg" />
                <div className="p-4">
                  <h3 className="font-semibold text-xl mb-2">Warme gerechten</h3>
                  <p className="text-sm text-gray-500 mb-4">(Rode Curry)</p>
                  <Link href="/warme-gerechten" className="inline-block px-6 py-2 border border-[#333] text-[#333] rounded-lg hover:bg-[#333] hover:text-white transition-colors">
                    Ontdekken!
                  </Link>
                </div>
              </div>
              {/* Category Card 3: Desserts */}
              <div className="bg-white rounded-lg shadow-md overflow-hidden text-center">
                <Image src="/images/chocomousse.jpg" alt="Desserts" width={300} height={200} layout="responsive" className="rounded-t-lg" />
                <div className="p-4">
                  <h3 className="font-semibold text-xl mb-2">Desserts</h3>
                  <p className="text-sm text-gray-500 mb-4">(Chocomousse &apos;fondant&apos;)</p>
                  <Link href="/desserts" className="inline-block px-6 py-2 border border-[#333] text-[#333] rounded-lg hover:bg-[#333] hover:text-white transition-colors">
                    Ontdekken!
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="w-full py-8 px-4 bg-[#FCEFDF] text-[#555] text-center shadow-inner mt-8">
          <div className="container mx-auto flex flex-col sm:flex-row justify-between items-center">
            <div className="flex space-x-4 mb-4 sm:mb-0">
              {/* Social Media Icons (placeholders) */}
              <a href="#" className="text-xl hover:text-[#333] transition-colors">f</a> {/* Facebook */}
              <a href="#" className="text-xl hover:text-[#333] transition-colors">i</a> {/* Instagram */}
              <a href="#" className="text-xl hover:text-[#333] transition-colors">w</a> {/* WhatsApp */}
            </div>
            <div className="text-sm">
              BE 1108.347.471 - <Link href="/privacy" className="hover:underline">Privacyverklaring</Link> - <Link href="/cookies" className="hover:underline">Cookies</Link>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
