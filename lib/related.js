/* Which service pages belong with a project: matched on how it was built. Only services that are switched on are linked. */
export function servicesForProject(project, services = []) {
  const how = `${project.platformType || ''} ${project.cms || ''} ${(project.technologies || []).join(' ')}`.toLowerCase();
  const want = [];
  if (/wordpress|elementor/.test(how)) want.push('wordpress-development');
  if (/woocommerce|shopify/.test(how)) want.push('ecommerce-website-development');
  if (/custom|next\.js|react|node/.test(how)) want.push('custom-website-development');
  want.push('business-website-design', 'website-redesign', 'seo', 'maintenance');
  return [...new Set(want)].map((slug) => services.find((s) => s.slug === slug)).filter(Boolean).slice(0, 5)
    .map((s) => ({ href: `/services/${s.slug}`, label: s.name }));
}
