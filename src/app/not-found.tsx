import Link from 'next/link';
import { AnnouncementBar } from '@/components/layout/announcement-bar';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { Container } from '@/components/ui/container';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <AnnouncementBar />
      <Header />
      <main id="main-content" className="flex flex-1 items-center py-24">
        <Container width="narrow" className="space-y-6 text-center">
          <p className="text-[0.7rem] font-medium uppercase tracking-[0.24em] text-gold-ink">
            404 &middot; Page Not Found
          </p>
          <h1 className="font-serif text-[clamp(2.25rem,4vw,3.5rem)] leading-tight text-charcoal">
            This drape could not be found
          </h1>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-umber">
            The page you requested may have moved or belongs to a later phase of the
            platform.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link href="/" className={cn(buttonVariants({ variant: 'primary' }))}>
              Return Home
            </Link>
            <Link href="/shop" className={cn(buttonVariants({ variant: 'outline' }))}>
              Explore Sarees
            </Link>
          </div>
        </Container>
      </main>
      <Footer />
    </div>
  );
}
