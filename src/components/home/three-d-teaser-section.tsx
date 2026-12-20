import { Container } from '@/components/ui/container';
import { SectionHeading } from '@/components/ui/section-heading';
import { Progressive3DViewer } from '@/components/3d/progressive-3d-viewer';
import { Reveal } from '@/components/animations/reveal';

export function ThreeDTeaserSection() {
  return (
    <section
      aria-labelledby="three-d-heading"
      className="on-dark border-b border-gold/25 bg-burgundy-deep py-20 text-ivory lg:py-28"
    >
      <Container>
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <Reveal className="space-y-6 lg:col-span-5">
            <SectionHeading
              headingId="three-d-heading"
              eyebrow="Progressive 3D Experience"
              title="Closer to the Sheen of Real Silk"
              tone="dark"
              description="Our 3D foundation is architected to stay invisible until you ask for it — keeping pages fast on Indian 4G networks and 100% functional without WebGL."
            />

            <ul className="space-y-3 border-t border-ivory/15 pt-6 text-sm text-ivory/80">
              <li className="flex items-start gap-3">
                <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-gold" />
                <span>
                  2D-first rendering: genuine high-resolution photography loads immediately.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-gold" />
                <span>
                  Click-to-load mobile WebGL 2 viewer respecting reduced motion &amp; data
                  saver preferences.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-gold" />
                <span>
                  Custom Blender-to-GLB saree assets arrive in Phase 6 (Draco + KTX2
                  budgets).
                </span>
              </li>
            </ul>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-7">
            <Progressive3DViewer
              posterSrc="/images/collections/col-heirloom-edit.jpg"
              posterAlt="Temporary 4:3 still-life preview of folded burgundy, ivory, and antique gold heirloom silk sarees (placeholder poster pending dedicated Phase 6 3D render)"
            />
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
