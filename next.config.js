/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    // The site is a single academic page now; old section routes point to their anchors.
    return [
      // (route matching is case-insensitive, so /Projects etc. are covered too)
      { source: "/projects", destination: "/#projects", permanent: true },
      { source: "/work", destination: "/#experience", permanent: true },
      { source: "/leadership", destination: "/#service", permanent: true },
      { source: "/:p(resume|blog|travel)", destination: "/", permanent: false },
    ];
  },
};

module.exports = nextConfig;
