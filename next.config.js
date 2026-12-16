/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    // The site is now a single page; old routes land on their section.
    // (Matching is case-insensitive, so /Projects is covered too.)
    return [
      { source: "/projects", destination: "/#projects", permanent: false },
      { source: "/work", destination: "/#research", permanent: false },
      { source: "/leadership", destination: "/#leadership", permanent: false },
      { source: "/:p(blog|travel)", destination: "/", permanent: false },
    ];
  },
};

module.exports = nextConfig;
