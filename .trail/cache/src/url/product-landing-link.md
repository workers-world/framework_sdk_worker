# src/url/product-landing-link.ts

- LinkLandingTier · type · L88-L88 — type LinkLandingTier = 'landing' | 'ambiguous' | 'not_landing';
- hostMatchesSuffix · function · L90-L93 — function hostMatchesSuffix(hostname: string, suffix: string): boolean
- isArticleHost · function · L95-L97 — function isArticleHost(hostname: string): boolean
- pathSegments · function · L99-L111 — function pathSegments(pathname: string): string[]
- parseHttpUrl · function · L113-L126 — function parseHttpUrl(url: string): URL | null
- classifyLinkLandingTier · function · L132-L170 — function classifyLinkLandingTier(url: string): LinkLandingTier
- needsMetaProbeForLanding · function · L173-L175 — function needsMetaProbeForLanding(url: string): boolean
- isLikelyProductLandingUrl · function · L178-L180 — function isLikelyProductLandingUrl(url: string): boolean
- describeProductLandingLink · function · L183-L190 — function describeProductLandingLink(url: string): string
