import Page from './[slug]/page';

export default function HomePage() {
  // This tells Next.js: "When someone visits /, show them the 'home' page."
  return <Page params={Promise.resolve({ slug: 'home' })} />;
}