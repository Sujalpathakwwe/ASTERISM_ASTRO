// Shared by the React HTML loader and standalone pages built by Vite.
export function consultationLinks(html) {
  return html
    .replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi, nav =>
      /href="\/?services(?:\.html)?"/i.test(nav)
        ? nav.replace(/<a\b[^>]*href="\/?pricing(?:\.html)?"[^>]*>\s*Pricing\s*<\/a>/gi, "")
        : nav)
    .replace(/(<a href="services.html">Explore readings[^<]*<span>[^<]*<\/span><\/a>)\s*<a href="pricing.html">View pricing[^<]*<span>[^<]*<\/span><\/a>/g, "$1")
    .replace(/href="\/?(?:services|pricing)(?:\.html)?(?=["#?])/gi, 'href="/consultations')
    .replace(/(<a[^>]*href="\/consultations"[^>]*>\s*)(?:Services|Pricing)(\s*<\/a>)/gi, "$1Consultations$2")
    .replace(/Back to Services|Explore Services/g, label => label.replace("Services", "Consultations"));
}
