/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      // The old multi-page routes now live as sections of the home page.
      // Matching is case-insensitive, so /Projects etc. are covered too.
      { source: "/projects", destination: "/#projects", permanent: true },
      { source: "/work", destination: "/#experience", permanent: true },
      { source: "/leadership", destination: "/#service", permanent: true },
      { source: "/resume", destination: "/resume.pdf", permanent: false },
      { source: "/:p(blog|travel)", destination: "/", permanent: false },
    ];
  },
};

module.exports = nextConfig;
